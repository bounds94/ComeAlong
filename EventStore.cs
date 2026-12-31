using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace ComeAlong;

/// Gathers every source for a region, cleans the results up and keeps the last good copy on disk.
public class EventStore(Sources sources, Geocoder places, IWebHostEnvironment env, ILogger<EventStore> log)
{
    static readonly JsonSerializerOptions J = new(JsonSerializerDefaults.Web) { WriteIndented = true };
    readonly SemaphoreSlim gate = new(1, 1);
    readonly Dictionary<string, Snapshot> cache = [];
    public static DateOnly Today => DateOnly.FromDateTime(TimeZoneInfo.ConvertTime(DateTimeOffset.UtcNow, TimeZoneInfo.FindSystemTimeZoneById("Europe/London")).DateTime);

    public List<Region> Regions { get; } = Directory.GetFiles(Path.Combine(env.ContentRootPath, "regions"), "*.json")
        .Select(f => JsonSerializer.Deserialize<Region>(File.ReadAllText(f), J)!).OrderBy(r => r.Name).ToList();

    string FileFor(string id) => Path.Combine(env.ContentRootPath, "data", id + ".json");

    public Snapshot? Get(string id)
    {
        if (Regions.All(r => r.Id != id)) return null;
        lock (cache)
        {
            if (cache.TryGetValue(id, out var s)) return s;
            if (!File.Exists(FileFor(id))) return null;
            try { return cache[id] = JsonSerializer.Deserialize<Snapshot>(File.ReadAllText(FileFor(id)), J)!; }
            catch (JsonException e) { log.LogWarning("Saved events unreadable, will fetch again: {Message}", e.Message); return null; }
        }
    }

    public async Task<Snapshot> Refresh(Region region, TimeSpan minAge, CancellationToken ct)
    {
        await gate.WaitAsync(ct);
        try
        {
            var old = Get(region.Id);
            if (old != null && DateTimeOffset.UtcNow - old.Updated < minAge) return old;
            var today = Today;
            var results = await Task.WhenAll(region.Sources.Where(s => s.Enabled).Select(async s =>
            {
                try
                {
                    var found = await sources.Read(s, today, region.DaysAhead, ct);
                    foreach (var e in found) Finish(e, s);
                    log.LogInformation("{Source}: {Count} events", s.Id, found.Count);
                    return (Source: s, Events: found, Status: new SourceStatus(s.Id, s.Name, s.Url, true, found.Count, null, DateTimeOffset.UtcNow));
                }
                catch (Exception e) when (!ct.IsCancellationRequested)
                {
                    log.LogWarning("{Source} failed: {Message}", s.Id, e.Message);
                    var kept = old == null ? [] : old.Events.Concat(old.Groups).Where(x => x.SourceId == s.Id).ToList();
                    var last = old?.Sources.FirstOrDefault(x => x.Id == s.Id)?.LastGood;
                    return (Source: s, Events: kept, Status: new SourceStatus(s.Id, s.Name, s.Url, false, kept.Count, e.Message, last));
                }
            }));
            var from = today.ToString("yyyy-MM-dd"); var to = today.AddDays(region.DaysAhead).ToString("yyyy-MM-dd");
            var families = region.Sources.ToDictionary(s => s.Id, s => s.Family ?? s.Id);
            var merged = Merge(results.SelectMany(r => r.Events), families);
            var snap = new Snapshot
            {
                Region = region.Id, RegionName = region.Name, Updated = DateTimeOffset.UtcNow, Sources = results.Select(r => r.Status).ToList(),
                Events = merged.Where(e => e.Date != null && string.CompareOrdinal(e.Date, from) >= 0 && string.CompareOrdinal(e.Date, to) <= 0)
                    .OrderBy(e => e.Date).ThenBy(e => e.Start ?? "99").ThenBy(e => e.Title).ToList(),
                Groups = merged.Where(e => e.Date == null).OrderBy(e => e.Title).ToList()
            };
            // Show the events straight away, then add map positions, which can take a minute the first time.
            await Save(snap, ct);
            if (await places.Locate([.. snap.Events, .. snap.Groups], region.Box, ct)) { snap.Updated = DateTimeOffset.UtcNow; await Save(snap, ct); }
            return snap;
        }
        finally { gate.Release(); }
    }

    async Task Save(Snapshot snap, CancellationToken ct)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(FileFor(snap.Region))!);
        var tmp = FileFor(snap.Region) + ".tmp";
        await File.WriteAllTextAsync(tmp, JsonSerializer.Serialize(snap, J), ct);
        File.Move(tmp, FileFor(snap.Region), true);
        // Hand visitors a finished copy, never one that is still being added to.
        var copy = JsonSerializer.Deserialize<Snapshot>(JsonSerializer.Serialize(snap, J), J)!;
        lock (cache) cache[snap.Region] = copy;
    }

    static readonly Regex CoreRx = new(@"over[- ]?(50|55|60|65)|aged (45|50|55|60|65)\+|older (people|adults)|\bseniors?\b|retire|pension|dementia|memory caf|coffee morning|tea dance|lunch club|knit|natter|chair[- ]based|gentle (exercise|walk|yoga|movement)|tai chi|walking (football|netball|cricket)|\brelaxed\b|captioned|audio descri|\bBSL\b|sign language|wheelchair|disab(led|ility)|community hub|warm space|craft|choir|friendship|parkinson|stroke|carers|wellbeing|physiotherapy", RegexOptions.IgnoreCase);

    static void Finish(Event e, Source s)
    {
        e.SourceId = s.Id; e.SourceName = s.Name;
        e.AccessLabels = e.AccessLabels.Concat(s.AccessLabels).Distinct().ToList();
        var v = s.Venues.FirstOrDefault(v => v.Match == "" || $"{e.Venue} {e.Summary}".Contains(v.Match, StringComparison.OrdinalIgnoreCase));
        if (v != null)
        {
            if (v.Match != "" || e.Venue == "") e.Venue = v.Name;
            e.Address = v.Address; if (v.Phone != null) e.Phone = v.Phone;
        }
        e.District = Regex.Match(e.Address, @"\b(S\d{1,2})(?=\s+\d[A-Z]{2}\b|\s*$|,|\s+\D|\d[A-Z]{2}\b)").Groups[1].Value;
        e.CheckNote ??= s.Note;
        e.Core = s.Core || CoreRx.IsMatch($"{e.Title} {e.Summary}");
        AccessRules.Apply(e, v?.Access ?? []);
        e.Id = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes($"{s.Id}|{e.Title}|{e.Date}|{e.Start}|{e.Venue}")))[..16].ToLowerInvariant();
    }

    static readonly HashSet<string> Dull = ["the", "and", "church", "hall", "sheffield", "street", "road", "community", "centre", "at", "of", "s", "st", "in", "for", "to", "a", "place", "theatre", "library", "welcome", "welcoming", "space", "united", "reformed", "tavern", "pub", "drop"];
    /// Words that describe a building rather than say where it is.
    static readonly HashSet<string> Building = ["scout", "hut", "methodist", "chapel", "old", "school", "room", "junction"];
    static HashSet<string> Words(string s) => Regex.Matches(s.ToLowerInvariant().Replace("’", "'"), @"[\p{L}\d]+").Select(m => m.Value.TrimEnd('s')).Where(w => w.Length > 1 && !Dull.Contains(w)).ToHashSet();

    /// The same session often appears in several lists. Keep the first (sources are in order of trust) and note any clash.
    static List<Event> Merge(IEnumerable<Event> all, Dictionary<string, string> family)
    {
        var kept = new List<Event>();
        foreach (var day in all.GroupBy(e => e.Date))
        {
            var here = new List<Event>();
            foreach (var e in day)
            {
                var title = Words(e.Title); var venue = Words(e.Venue + " " + e.Address);
                var twin = here.FirstOrDefault(k =>
                {
                    if (k.Title == e.Title && k.Start == e.Start && k.Venue == e.Venue) return true;
                    if (k.SourceId == e.SourceId) return false;
                    var sameTitle = Words(k.Title).Intersect(title).Any();
                    var shared = Words(k.Venue + " " + k.Address).Intersect(venue).Where(w => !Regex.IsMatch(w, @"^s\d+$")).ToList();
                    var sharedVenue = shared.Any(w => !Building.Contains(w)) ? shared.Count : 0;
                    var family_ = family.GetValueOrDefault(k.SourceId) == family.GetValueOrDefault(e.SourceId);
                    return family_ ? sharedVenue >= 2 && (sameTitle || (k.Start != null && k.Start == e.Start)) : sameTitle && k.Start == e.Start && sharedVenue >= 2;
                });
                if (twin == null) { here.Add(e); continue; }
                if (twin.Start == null && e.Start != null) { twin.Start = e.Start; twin.End = e.End; }
                else if (e.Start != null && twin.Start != e.Start) twin.CheckNote = $"Another listing gives a different start time ({e.Start}). Please check before you set off.";
                if (twin.Phone == "") twin.Phone = e.Phone;
                if (twin.Image == "" && e.Image != "") { twin.Image = e.Image; twin.Listing = e.Listing; }
                if (twin.Price == "unknown") { twin.Price = e.Price; twin.PriceText = e.PriceText; }
                if (twin.District == "") { twin.District = e.District; if (!Regex.IsMatch(twin.Address, @"\bS\d") && e.Address != "") twin.Address = e.Address; }
            }
            kept.AddRange(here);
        }
        return kept;
    }
}

/// Fetches at start-up if the saved copy is old, then twice a day.
public class Refresher(EventStore store, ILogger<Refresher> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            foreach (var r in store.Regions)
                try { await store.Refresh(r, TimeSpan.FromHours(11), ct); }
                catch (Exception e) when (!ct.IsCancellationRequested) { log.LogError(e, "Refresh failed for {Region}", r.Id); }
            await Task.Delay(TimeSpan.FromHours(1), ct);
        }
    }
}
