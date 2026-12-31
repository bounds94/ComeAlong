using System.Net;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace ComeAlong;

/// One reader per website layout. To add a town, add a regions/*.json file; only a new layout needs a new reader.
public partial class Sources(HttpClient http, ILogger<Sources> log)
{
    const RegexOptions IS = RegexOptions.IgnoreCase | RegexOptions.Singleline;

    public Task<List<Event>> Read(Source s, DateOnly today, int days, CancellationToken ct) => s.Type switch
    {
        "sheff-events-api" => SheffEvents(s, today, days, ct),
        "srsb" => Srsb(s, ct),
        "sheffield-theatres" => Theatres(s, ct),
        "timetable-rows" => TimetableRows(s, today, days, ct),
        "weekday-columns" => WeekdayColumns(s, today, days, ct),
        "page-watch" => PageWatch(s, today, days, ct),
        "sitemap-jsonld" => SitemapJsonLd(s, today, ct),
        _ => throw new InvalidOperationException($"Unknown source type '{s.Type}'")
    };

    // ---------- Open events API ----------
    async Task<List<Event>> SheffEvents(Source s, DateOnly today, int days, CancellationToken ct)
    {
        var weeks = Enumerable.Range(0, (days + 6) / 7).Select(i => today.AddDays(i * 7));
        var found = new System.Collections.Concurrent.ConcurrentBag<Event>();
        // Two at a time: quick enough, and polite to a site one person runs.
        await Parallel.ForEachAsync(weeks, new ParallelOptions { MaxDegreeOfParallelism = 2, CancellationToken = ct }, async (from, c) =>
        {
            for (var page = 1; page <= 4; page++)
            {
                using var doc = JsonDocument.Parse(await http.GetStringAsync($"{s.Url}?from={from:yyyy-MM-dd}&to={from.AddDays(6):yyyy-MM-dd}&per_page=100&page={page}", c));
                foreach (var x in doc.RootElement.GetProperty("data").EnumerateArray())
                {
                    var cats = x.GetProperty("categories").EnumerateArray().Select(v => v.GetString() ?? "").ToList();
                    var title = Text(Str(x, "title"));
                    if (Skip(title, cats)) continue;
                    var free = x.TryGetProperty("free", out var f) && f.ValueKind == JsonValueKind.True;
                    var priceText = Str(x, "price_from");
                    if (priceText.Length > 0 && char.IsDigit(priceText[0])) priceText = "£" + priceText;
                    var hasPrice = Regex.IsMatch(priceText, @"[1-9]");
                    found.Add(new Event
                    {
                        Title = title, Summary = Short(Clean(Text(Str(x, "summary")))),
                        Date = Str(x, "start_date"), Start = Nul(Str(x, "start_time")), End = Nul(Str(x, "end_time")),
                        Venue = x.TryGetProperty("venue", out var v) && v.ValueKind == JsonValueKind.Object ? Text(Str(v, "name")) : "",
                        Address = Text(Str(x, "address")), Lat = Num(x, "lat"), Lng = Num(x, "lng"), Online = x.TryGetProperty("online", out var o) && o.ValueKind == JsonValueKind.True,
                        Price = free ? "free" : hasPrice ? "paid" : "unknown", PriceText = free ? "Free" : hasPrice ? priceText : "",
                        Url = Nul(Str(x, "source_url")) ?? Str(x, "url"), Listing = Str(x, "url"), Tickets = Str(x, "ticket_url"), Image = Str(x, "image"), Kind = cats.FirstOrDefault() ?? "other"
                    });
                }
                if (!doc.RootElement.GetProperty("meta").GetProperty("has_more").GetBoolean()) break;
            }
        });
        var list = found.ToList(); OwnPictures(list);
        return list;
    }

    /// Keeps a picture only when it belongs to the event: not a stock photo, and not a filler shared by unrelated events.
    public static void OwnPictures(List<Event> list)
    {
        var shared = list.Where(e => e.Image != "").GroupBy(e => e.Image).Where(g => g.Select(e => e.Title).Distinct().Count() > 2).Select(g => g.Key).ToHashSet();
        foreach (var e in list) if (!e.Image.StartsWith("https://") || shared.Contains(e.Image) || Regex.IsMatch(e.Image, @"/(?:sheffield|unsplash|pexels|pixabay)-[\w-]{5,}-\d+x\d+\.\w+$", RegexOptions.IgnoreCase)) e.Image = "";
    }

    static readonly HashSet<string> SkipCats = ["club-nights", "family-kids", "tech", "tech-workshops", "tech-socials", "tech-coworking", "gaming-events", "business-networking"];
    static bool Skip(string title, List<string> cats) => cats.Any(SkipCats.Contains) ||
        Regex.IsMatch(title, @"toddler|\bbab(y|ies)\b|\bkids?\b|children|under ?\d+s?\b|\bU\d+\b|student|founder|cowork|staff[ -]only|networking|property deal|20s|30s|dating|hen party|supervis|\bPGRs?\b", RegexOptions.IgnoreCase);

    // ---------- Sheffield Royal Society for the Blind ----------
    async Task<List<Event>> Srsb(Source s, CancellationToken ct)
    {
        var html = await http.GetStringAsync(s.Url, ct);
        var list = new List<Event>();
        foreach (Match m in Regex.Matches(html, @"<a href=""(?<u>[^""]*)"">\s*<h2>(?<t>.*?)</h2>\s*</a>.*?<p>(?<p>.*?)</p>", IS))
        {
            var head = Text(m.Groups["t"].Value);
            var date = Regex.Match(head, @"\d{2}/\d{2}/\d{4}");
            if (!date.Success || Schedule.LongDate(date.Value) is not { } d) continue;
            var title = head.Replace(date.Value, "").Trim();
            if (Regex.IsMatch(title, "closed|postal", RegexOptions.IgnoreCase)) continue;
            var when = Regex.Replace(Text(m.Groups["p"].Value), @"\s*Read More.*$", "", RegexOptions.IgnoreCase).Trim();
            var (start, end) = Schedule.Times(when);
            var place = Regex.Match(when, @"\bat (.+)$").Groups[1].Value;
            list.Add(new Event
            {
                Title = title.Replace("RSS ", "Rotherham Sight & Sound "), Summary = when, Date = d.ToString("yyyy-MM-dd"), Start = start, End = end,
                Venue = place, Online = when.Contains("Zoom", StringComparison.OrdinalIgnoreCase),
                Phone = when.Contains("RSS in Rotherham") ? "" : s.Phone ?? "", Url = Abs(s.Url, m.Groups["u"].Value), Kind = "sight-loss"
            });
        }
        return Expect(list, s);
    }

    // ---------- Sheffield Theatres accessible performances ----------
    async Task<List<Event>> Theatres(Source s, CancellationToken ct)
    {
        var html = await http.GetStringAsync(s.Url, ct);
        var list = new List<Event>();
        foreach (var block in Regex.Split(html, @"Instances on\s*</span>").Skip(1))
        {
            if (Schedule.LongDate(Text(block[..Math.Max(0, block.IndexOf("</span>", StringComparison.Ordinal))])) is not { } d) continue;
            foreach (var one in block.Split("class=\"c-instance c-instance--calendar\"").Skip(1))
            {
                var link = Regex.Match(one, @"<h5[^>]*>\s*<a href=""([^""]+)""[^>]*>(.*?)</a>", IS);
                if (!link.Success) continue;
                var notes = Regex.Match(one, @"aria-label=""Notes\.""[^>]*>(.*?)<v-tooltip", IS).Groups[1].Value;
                var labels = Text(notes).Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries)
                    .Select(l => l == "Signed" ? "BSL signed performance" : l).ToList();
                var room = Text(Regex.Match(one, @"c-instance__venue[^>]*>(.*?)</span>", IS).Groups[1].Value);
                list.Add(new Event
                {
                    Title = Text(link.Groups[2].Value), Date = d.ToString("yyyy-MM-dd"), Start = Schedule.Times(Text(Regex.Match(one, @"<time[^>]*>(.*?)</time>", IS).Groups[1].Value)).Start,
                    Summary = labels.Count > 0 ? string.Join(", ", labels) + "." : "", AccessLabels = labels,
                    Venue = room.Length > 0 ? $"{room} Theatre" : "", Url = link.Groups[1].Value, Phone = s.Phone ?? "", Price = "paid", PriceText = "Ticketed", Kind = "theatre"
                });
            }
        }
        return Expect(list, s);
    }

    // ---------- Three column timetable: activity | venue and times | contact ----------
    async Task<List<Event>> TimetableRows(Source s, DateOnly today, int days, CancellationToken ct)
    {
        var list = new List<Event>();
        foreach (var cells in Rows(await http.GetStringAsync(s.Url, ct)))
        {
            if (cells.Count < 3) continue;
            var about = Lines(cells[0]); var where = Lines(cells[1]);
            if (about.Count == 0 || where.Count == 0 || about[0].StartsWith("Activity") || about[0].Contains("Timetable")) continue;
            var bold = Text(Regex.Match(cells[0], @"<strong>(.*?)</strong>", IS).Groups[1].Value);
            var title = Tidy(bold.Length > 3 ? bold : about[0]);
            var summary = string.Join(" ", about);
            if (title.Length > 3 && summary.StartsWith(title, StringComparison.OrdinalIgnoreCase)) summary = summary[title.Length..];
            // Contact names and personal emails and mobiles are left out on purpose. Office numbers and the source link are enough.
            var phones = Phones(cells[2]).Where(p => !p.StartsWith("07")).ToList();
            var parts = Split(where); var single = parts.Count == 1;
            foreach (var (venue, timing, note) in parts)
            {
                var ev = new Event
                {
                    Title = title, Summary = Short(Tidy($"{Tidy(summary)}. {Regex.Replace(note, @"Contact \w+ for", "Contact the organiser for")}")), Venue = Tidy(venue), Address = Tidy(venue), Phone = phones.Count == 1 || (single && phones.Count > 0) ? phones[0] : "", Url = s.Url,
                    Kind = "community", Pattern = Tidy(timing), PriceText = Regex.Match(string.Join(" ", Lines(cells[2])), @"£\d+[^,.]*(, £\d+[^,.]*)?").Value
                };
                if (ev.PriceText.Length > 0) ev.Price = "paid";
                Expand(list, ev, Schedule.Parse(timing), today, days);
            }
        }
        return Expect(list, s);
    }

    /// Splits "Hall A - Monday 10-11am / Hall B - Tuesday 2pm" into one entry per venue.
    public static List<(string Venue, string Timing, string Note)> Split(List<string> lines)
    {
        var result = new List<(string, string, string)>();
        string venue = "", timing = "", note = "";
        void Flush() { if (venue != "") result.Add((venue, timing, note.Trim())); venue = timing = note = ""; }
        foreach (var line in lines)
        {
            var at = Schedule.TimingIndex(line);
            if (at < 0 && timing != "" && Schedule.Times(line).Start != null) at = 0;
            if (at >= 0)
            {
                var before = line[..at].Trim(' ', '-', '–', '(', ',');
                if (before != "")
                {
                    if (timing != "") Flush();
                    venue = $"{venue} {before}".Trim();
                }
                timing = $"{timing} {line[at..]}".Trim();
            }
            else if (timing == "") venue = $"{venue} {line}".Trim();
            else if (Regex.IsMatch(line, @"^(this|option|contact|phone|please|book|no |refresh)", RegexOptions.IgnoreCase)) note += " " + line;
            else { Flush(); venue = line; }
        }
        Flush();
        return result;
    }

    // ---------- Weekly table with a column for each weekday ----------
    async Task<List<Event>> WeekdayColumns(Source s, DateOnly today, int days, CancellationToken ct)
    {
        var list = new List<Event>();
        var addresses = new Dictionary<string, string>();
        foreach (var cells in Rows(await http.GetStringAsync(s.Url, ct)))
        {
            if (cells.Count != 5) continue;
            for (var i = 0; i < 5; i++)
            {
                var lines = Lines(cells[i]);
                if (lines.Count < 2) continue;
                var timed = lines.FirstOrDefault(l => Schedule.Times(l).Start != null) ?? lines.FirstOrDefault(l => Regex.IsMatch(l, @"\d\s*(am|pm)", RegexOptions.IgnoreCase));
                if (timed == null) continue;
                var all = string.Join(" ", lines);
                // Fold in ordinals such as "1st and 3rd Tuesdays" that sit on another line from the time.
                var sched = Schedule.Parse(all, DayOfWeek.Monday + i);
                sched = sched with { Days = [DayOfWeek.Monday + i], Start = Schedule.Times(timed).Start, End = Schedule.Times(timed).End, Undated = Regex.IsMatch(all, "alternate|ad hoc|tbc", RegexOptions.IgnoreCase) };
                var place = Tidy(Regex.Replace(lines[0], @"\s*(Lunch Club|,\s*corner of.*)$", "", RegexOptions.IgnoreCase)).Replace("Friday Club ", "");
                var addr = lines.FirstOrDefault(l => Regex.IsMatch(l, @"\bS\d{1,2}\s*\d[A-Z]{2}\b")) ?? "";
                if (addr != "") addresses.TryAdd(place, addr); else addr = addresses.GetValueOrDefault(place, "");
                var named = lines.Where(l => !l.Contains(".org") && !l.Contains(".co.uk") && !l.Contains("wordpress"))
                    .Select(l => Regex.Match(l, @"(pop in for a cuppa|knit and natter|exercise for older people|social group|singing teapot choir|coffee morning|social club|sporting chatter|friday club|lunch club)", RegexOptions.IgnoreCase))
                    .FirstOrDefault(m => m.Success)?.Value;
                var (st, en) = (sched.Start, sched.End);
                var allDay = st != null && en != null && TimeOnly.Parse(en) - TimeOnly.Parse(st) >= TimeSpan.FromHours(5);
                var extra = lines.Skip(1).Where(l => l != addr && !Regex.IsMatch(l, @"\.org|\.co\.uk|@|http|wordpress|slclm|sttims|taptonchurch|^\W*$|^Sheffield, S") && !Regex.IsMatch(l, @"^[\d\s:.–-]*(am|pm)?\s*(to|–|-)?\s*[\d\s:.]*(am|pm|noon),?$")).ToList();
                var cost = Regex.Match(all, @"£\d+(\.\d\d)?[^.;]{0,15}").Value;
                var ev = new Event
                {
                    Title = named != null ? char.ToUpper(named[0]) + named[1..].ToLowerInvariant() : allDay ? $"Drop in to {place}" : $"Welcome Place at {place}",
                    Summary = Short("A friendly, warm place to meet people. " + string.Join(". ", extra)),
                    Venue = place, Address = addr, Url = s.Url, Kind = allDay ? "drop-in" : "welcome-place", Pattern = Tidy($"{DayOfWeek.Monday + i}s. {timed}"),
                    Price = cost != "" ? "paid" : "free", PriceText = cost != "" ? cost : "Free",
                    Phone = Phones(cells[i]).FirstOrDefault() ?? ""
                };
                Expand(list, ev, sched, today, days);
            }
        }
        return Expect(list, s);
    }

    // ---------- A schedule written as a sentence ----------
    async Task<List<Event>> PageWatch(Source s, DateOnly today, int days, CancellationToken ct)
    {
        var lines = Lines(await http.GetStringAsync(s.Url, ct));
        var list = new List<Event>();
        foreach (var w in s.Watch)
        {
            var line = lines.FirstOrDefault(l => l.Contains(w.Find, StringComparison.OrdinalIgnoreCase) && Schedule.HasDay(l) && Schedule.Times(l).Start != null)
                ?? throw new InvalidOperationException($"The page no longer has a schedule for '{w.Find}'");
            var ev = new Event { Title = w.Title, Summary = w.Summary, Venue = w.Venue, Address = w.Address, Phone = w.Phone ?? "", Price = w.Price ?? "unknown", PriceText = w.PriceText, Url = s.Url, Kind = "community" };
            var from = Schedule.TimingIndex(line);
            ev.Pattern = Short(line[from..]);
            Expand(list, ev, Schedule.Parse(line), today, days);
        }
        return list;
    }

    // ---------- Any site whose event pages carry schema.org data ----------
    async Task<List<Event>> SitemapJsonLd(Source s, DateOnly today, CancellationToken ct)
    {
        var xml = await http.GetStringAsync(s.Url, ct);
        var pages = Regex.Matches(xml, @"<loc>([^<]+)</loc>(?:\s*<lastmod>([^<]+)</lastmod>)?", IS)
            .Select(m => (Url: WebUtility.HtmlDecode(m.Groups[1].Value), Mod: DateTimeOffset.TryParse(m.Groups[2].Value, out var t) ? t : DateTimeOffset.MinValue))
            .Where(p => p.Url.TrimEnd('/').Count(ch => ch == '/') > 3).OrderByDescending(p => p.Mod).Take(s.MaxPages).ToList();
        var found = new System.Collections.Concurrent.ConcurrentBag<Event>();
        await Parallel.ForEachAsync(pages, new ParallelOptions { MaxDegreeOfParallelism = 3, CancellationToken = ct }, async (p, c) =>
        {
            var html = await http.GetStringAsync(p.Url, c);
            foreach (Match m in Regex.Matches(html, @"<script[^>]*ld\+json[^>]*>(.*?)</script>", IS))
            {
                try
                {
                    using var doc = JsonDocument.Parse(Regex.Replace(m.Groups[1].Value, @"[\t\r\n]+", " "), new() { AllowTrailingCommas = true });
                    var x = doc.RootElement;
                    if (x.ValueKind != JsonValueKind.Object || Str(x, "@type") != "Event") continue;
                    var st = Regex.Match(Str(x, "startDate"), @"^(\d{4}-\d{1,2}-\d{1,2})(?:T(\d{2}:\d{2}))?");
                    var en = Regex.Match(Str(x, "endDate"), @"T(\d{2}:\d{2})");
                    if (!st.Success || Schedule.LongDate(st.Groups[1].Value) is not { } d || d < today) continue;
                    string venue = "", addr = "";
                    if (x.TryGetProperty("location", out var loc))
                    {
                        if (loc.ValueKind == JsonValueKind.Array && loc.GetArrayLength() > 0) loc = loc[0];
                        if (loc.ValueKind == JsonValueKind.Object)
                        {
                            venue = Text(Str(loc, "name"));
                            if (loc.TryGetProperty("address", out var a)) addr = a.ValueKind == JsonValueKind.Object ? Text(Str(a, "streetAddress")) : Text(a.ToString());
                        }
                    }
                    found.Add(new Event
                    {
                        Title = Text(Str(x, "name")), Summary = Short(Text(Str(x, "description"))), Date = d.ToString("yyyy-MM-dd"), Start = Nul(st.Groups[2].Value), End = Nul(en.Groups[1].Value),
                        Venue = venue, Address = addr, Online = Str(x, "name").Contains("online", StringComparison.OrdinalIgnoreCase), Url = p.Url, Kind = "community"
                    });
                }
                catch (JsonException e) { log.LogWarning("Skipped unreadable event data on {Url}: {Message}", p.Url, e.Message); }
            }
        });
        return [.. found];
    }

    // ---------- Helpers ----------
    static void Expand(List<Event> list, Event e, Schedule sc, DateOnly today, int days)
    {
        e.Start = sc.Start; e.End = sc.End;
        e.CheckNote = "Dates worked out from the regular timetable. Please check it is running before you set off.";
        var dates = sc.Dates(today, days).ToList();
        if (dates.Count == 0) { e.Date = null; e.CheckNote = "Dates are not published. Please contact them to find out when it is on."; list.Add(e); return; }
        foreach (var d in dates)
        {
            var copy = JsonSerializer.Deserialize<Event>(JsonSerializer.Serialize(e))!;
            copy.Date = d.ToString("yyyy-MM-dd");
            if (d is { Month: 12, Day: >= 24 } or { Month: 1, Day: <= 2 }) copy.CheckNote = "Christmas and New Year: many groups take a break. Please check before you set off.";
            list.Add(copy);
        }
    }

    /// A page that suddenly yields nothing has usually been redesigned. Fail loudly so the last good copy is kept.
    static List<Event> Expect(List<Event> l, Source s) => l.Count > 0 ? l : throw new InvalidOperationException("No events found. The page layout may have changed.");

    static List<List<string>> Rows(string html) => Regex.Matches(html, @"<tr[^>]*>(.*?)</tr>", IS)
        .Select(r => Regex.Matches(r.Groups[1].Value, @"<t[dh][^>]*>(.*?)</t[dh]>", IS).Select(c => c.Groups[1].Value).ToList()).ToList();

    static List<string> Lines(string html) => Regex.Split(Regex.Replace(html, @"<(script|style)[^>]*>.*?</\1>", "", IS), @"</(?:p|li|div|h\d|tr)>|<br\s*/?>", IS)
        .Select(Text).Where(l => Regex.IsMatch(l, @"\w")).ToList();

    static List<string> Phones(string html) => Regex.Matches(string.Join(" ", Lines(html)), @"(?<!\d)0\d(?:[\d ]{8,11})\d(?!\d)")
        .Select(m => m.Value.Trim()).Where(p => p.Count(char.IsDigit) is 10 or 11).Distinct().ToList();

    public static string Text(string html) => Regex.Replace(WebUtility.HtmlDecode(Regex.Replace(WebUtility.HtmlDecode(html), @"</?[a-zA-Z][^>]*>", m => Regex.IsMatch(m.Value, "^</?(sup|b|strong|em|i|a)\\b", RegexOptions.IgnoreCase) ? "" : " ")).Replace('\u00a0', ' '), @"\s+", " ").Trim();
    static string Tidy(string s) => Regex.Replace(Regex.Replace(s, @"\s+", " "), @"^[\s\-–:.,/&]+|[\s\-–:,/&(]+$|(?<=\.)\s*\.+", "").Trim();
    /// Some feeds leave half a web tag at the front of a description.
    public static string Clean(string s) => Regex.Replace(s, "^[^<>]*=\"[^<>]*\">\\s*", "");
    static string Short(string s) => s.Length <= 600 ? s : s[..s.LastIndexOf(' ', 595)] + "…";
    static string Str(JsonElement e, string k) => e.TryGetProperty(k, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString()! : "";
    static double? Num(JsonElement e, string k) => e.TryGetProperty(k, out var v) && v.ValueKind == JsonValueKind.Number ? v.GetDouble() : null;
    static string? Nul(string s) => s == "" ? null : s;
    static string Abs(string page, string href) => new Uri(new Uri(page), href).ToString();
}
