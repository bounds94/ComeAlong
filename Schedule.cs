using System.Globalization;
using System.Text.RegularExpressions;

namespace ComeAlong;

/// Reads the way people write timetables: "1st and 3rd Thursday of the month", "Mondays 10am - 12 noon".
public record Schedule(List<DayOfWeek> Days, List<int> Weeks, bool Undated, string? Start, string? End)
{
    const RegexOptions I = RegexOptions.IgnoreCase;
    static readonly Regex DayRx = new(@"\b(mon|tues|wednes|thurs|fri|satur|sun)days?\b", I);
    static readonly Regex OrdRx = new(@"\b(1st|2nd|3rd|4th|first|second|third|fourth|last)\b(?!\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))", I);
    static readonly Regex VagueRx = new(@"alternate|ad hoc|tbc|to be confirmed|multiple days|fortnight", I);
    static readonly Regex MonthlyRx = new(@"\bmonthly\b|of the month|of every month", I);
    static readonly Regex RangeRx = new(@"(?<![\d.:£])(\d{1,2})(?:\s*[:.]\s*(\d{2}))?\s*(am|pm|noon)?\.?\s*(?:-|–|—|to|until)\s*(\d{1,2})(?:\s*[:.]\s*(\d{2}))?\s*(am|pm|noon|p\.m|a\.m)?(?!\d)", I);
    static readonly Regex OneRx = new(@"(?<![\d.:£])(\d{1,2})(?:\s*[:.]\s*(\d{2}))?\s*(am|pm)\b", I);

    public static bool HasDay(string s) => DayRx.IsMatch(s);
    public static bool HasTiming(string s) => DayRx.IsMatch(s) || OrdRx.IsMatch(s) || VagueRx.IsMatch(s) || Times(s).Start != null;

    /// Index of the first piece of timing in a line, or -1.
    public static int TimingIndex(string s)
    {
        var hits = new[] { DayRx.Match(s), OrdRx.Match(s), VagueRx.Match(s), MonthlyRx.Match(s) }.Where(m => m.Success).Select(m => m.Index).ToList();
        return hits.Count == 0 ? -1 : hits.Min();
    }

    public static Schedule Parse(string text, DayOfWeek? column = null)
    {
        var days = DayRx.Matches(text).Select(m => Day(m.Groups[1].Value)).Distinct().ToList();
        if (days.Count == 0 && column is { } c) days.Add(c);
        var weeks = OrdRx.Matches(text).Select(m => m.Value.ToLowerInvariant() switch
        {
            "1st" or "first" => 1, "2nd" or "second" => 2, "3rd" or "third" => 3, "4th" or "fourth" => 4, _ => -1
        }).Distinct().ToList();
        var vague = days.Count == 0 || VagueRx.IsMatch(text) || (weeks.Count == 0 && MonthlyRx.IsMatch(text));
        var (start, end) = Times(text);
        return new(days, weeks, vague, start, end);
    }

    public IEnumerable<DateOnly> Dates(DateOnly from, int count)
    {
        if (Undated) yield break;
        for (var d = from; d < from.AddDays(count); d = d.AddDays(1))
        {
            if (!Days.Contains(d.DayOfWeek)) continue;
            var last = d.AddDays(7).Month != d.Month;
            if (Weeks.Count == 0 || Weeks.Contains((d.Day - 1) / 7 + 1) || (last && Weeks.Contains(-1))) yield return d;
        }
    }

    public static (string? Start, string? End) Times(string text)
    {
        foreach (Match m in RangeRx.Matches(text))
        {
            int h1 = int.Parse(m.Groups[1].Value), h2 = int.Parse(m.Groups[4].Value);
            int m1 = m.Groups[2].Success ? int.Parse(m.Groups[2].Value) : 0, m2 = m.Groups[5].Success ? int.Parse(m.Groups[5].Value) : 0;
            string a = Mer(m.Groups[3].Value), b = Mer(m.Groups[6].Value);
            if (h1 is < 1 or > 12 || h2 is < 1 or > 12 || m1 > 59 || m2 > 59) continue;
            if (a == "" && b == "" && !m.Groups[2].Success && !m.Groups[5].Success) continue; // "2-4" could be anything
            if (b == "") b = a == "pm" || h2 == 12 || h2 < 8 || (a == "am" && h2 < h1) ? "pm" : "am";
            var end = To24(h2, b) * 60 + m2;
            if (a == "")
            {
                var same = To24(h1, b) * 60 + m1;
                a = same < end ? b : b == "pm" ? "am" : "pm";
            }
            var start = To24(h1, a) * 60 + m1;
            // "12am - 3pm" is a typing slip on a daytime listing, so do not repeat either reading as fact.
            if (start < 6 * 60 || end <= start) return (null, null);
            return (Clock(start), Clock(end));
        }
        var one = OneRx.Match(text);
        if (one.Success)
        {
            int h = int.Parse(one.Groups[1].Value), mi = one.Groups[2].Success ? int.Parse(one.Groups[2].Value) : 0;
            if (h is >= 1 and <= 12 && mi < 60) return (Clock(To24(h, one.Groups[3].Value.ToLowerInvariant()) * 60 + mi), null);
        }
        return (null, null);
    }

    static string Mer(string s) => s.ToLowerInvariant().Replace(".", "") switch { "noon" => "pm", var x => x };
    static int To24(int h, string mer) => mer == "pm" ? (h == 12 ? 12 : h + 12) : (h == 12 ? 0 : h);
    static string Clock(int mins) => $"{mins / 60:00}:{mins % 60:00}";
    static DayOfWeek Day(string s) => s.ToLowerInvariant() switch
    {
        "mon" => DayOfWeek.Monday, "tues" => DayOfWeek.Tuesday, "wednes" => DayOfWeek.Wednesday, "thurs" => DayOfWeek.Thursday,
        "fri" => DayOfWeek.Friday, "satur" => DayOfWeek.Saturday, _ => DayOfWeek.Sunday
    };

    public static DateOnly? LongDate(string s) =>
        DateOnly.TryParseExact(s.Trim(), ["dddd d MMMM yyyy", "d MMMM yyyy", "dd/MM/yyyy", "yyyy-M-d"], CultureInfo.GetCultureInfo("en-GB"), DateTimeStyles.None, out var d) ? d : null;
}
