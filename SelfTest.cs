
namespace ComeAlong;

/// Run with: dotnet run -- --selftest
public static class SelfTest
{
    static int failed, passed;
    static void Is<T>(string name, T actual, T expected)
    {
        if (EqualityComparer<T>.Default.Equals(actual, expected)) { passed++; return; }
        failed++; Console.WriteLine($"FAIL {name}\n  expected {expected}\n  got      {actual}");
    }

    public static int Run()
    {
        void T(string s, string? a, string? b) => Is($"time '{s}'", Schedule.Times(s), (a, b));
        T("Monday 10.30 -11.30am", "10:30", "11:30"); T("Monday 10 - 11am", "10:00", "11:00"); T("Monday 1.30 - 2.30pm", "13:30", "14:30");
        T("Thursday 12 - 1pm", "12:00", "13:00"); T("10.15 - 11.45", "10:15", "11:45"); T("10.30am to 1pm.", "10:30", "13:00");
        T("2 - 4pm", "14:00", "16:00"); T("9:30 – 12:30pm", "09:30", "12:30"); T("2- 3:30pm", "14:00", "15:30"); T("12 :30 – 2:00pm", "12:30", "14:00");
        T("10-12pm", "10:00", "12:00"); T("11 – 2:15pm", "11:00", "14:15"); T("Mondays 10am-12 noon", "10:00", "12:00"); T("10am-12noon", "10:00", "12:00");
        T("3.00 - 5.00pm FREE", "15:00", "17:00"); T("from 2 to 4 p.m.", "14:00", "16:00"); T("2.30pm.", "14:30", null); T("12am- 3pm", null, null);
        T("Tel 0114 236 9333", null, null); T("Every Monday from 1pm to 2:30pm at SRSB", "13:00", "14:30"); T("Entry £5 to 7", null, null);
        T("7:15pm", "19:15", null); T("10:30am", "10:30", null); T("12:30 – 6:30pm", "12:30", "18:30");

        var jan = new DateOnly(2027, 1, 1);
        void D(string s, string expected) => Is($"dates '{s}'", string.Join(",", Schedule.Parse(s).Dates(jan, 31).Select(d => d.Day)), expected);
        D("Thursdays - 1st and 3rd Thursday of the month", "7,21"); D("first and third Tuesdays of the month", "5,19"); D("Tuesdays (2nd and 4th Tuesday of the month)", "12,26");
        D("last Saturday of the month, 2.30pm", "30"); D("Mondays (weekly), 2 - 4pm", "4,11,18,25"); D("Wednesday (monthly).", ""); D("monthly on Thursdays", "");
        D("multiple days of the week", ""); D("monthly, 2nd Monday", "11"); D("Monday 21st Sept, then ad hoc dates", ""); D("Second Friday of every month 12.30pm to 2pm", "8");

        var many = Sources.Split(["Bradway Community Hall - Monday 10.30 -11.30am", "Fulwood Old Chapel -", "Monday 10 - 11am", "Westminster TARA,", "53 Westminster Crescent", "Wednesday 10.30 - 11.30am"]);
        Is("split venues", string.Join("|", many.Select(m => m.Venue)), "Bradway Community Hall|Fulwood Old Chapel -|Westminster TARA, 53 Westminster Crescent");

        string A(string need, string title, string summary = "", string kind = "", params string[] labels)
        {
            var e = new Event { Title = title, Summary = summary, Kind = kind, AccessLabels = [.. labels] };
            AccessRules.Apply(e, []); return e.Access[need].Status;
        }
        Is("not accessible beats accessible", A("wheelchair", "Tour", "Sorry, this is not wheelchair accessible"), "no");
        Is("step-free", A("wheelchair", "Coffee", "Step-free access"), "yes");
        Is("unstated is ask", A("wheelchair", "Coffee morning"), "ask");
        Is("signed copies is not BSL", A("deaf", "Book talk", "Signed copies on sale"), "no");
        Is("designed is not BSL", A("deaf", "Pottery", "Designed for beginners"), "ask");
        Is("signed show", A("deaf", "Dirty Dancing", "", "theatre", "BSL signed performance"), "yes");
        Is("blind date is not sight support", A("sight", "Blind date night"), "ask");
        Is("film without AD", A("sight", "Film night"), "no");
        Is("film with AD", A("sight", "Film night", "Audio described"), "yes");
        Is("memory cafe", A("dementia", "Crosspool Memory Café"), "yes");
        Is("memory lane is not dementia", A("dementia", "Memory lane exhibition"), "ask");
        string? N(string v) => Geocoder.Name(new Event { Venue = v });
        Is("vague saint is not looked up", N("St Peter/St Oswald’s Abbeydale Road"), null);
        Is("venue name tidied", N("Cross Scythes, Totley - Friendship Club (no need to book)."), "Cross Scythes, Totley");
        Is("area is not a venue", N("A venue in Totley"), null);
        Is("library kept", N("Totley Library/CRIC"), "Totley Library");
        Is("stray web code removed", Sources.Clean("= 17\" style=\"display: none\" class=\"btn\">Live stats"), "Live stats");
        Is("plain description kept", Sources.Clean("Tea, cake and a chat."), "Tea, cake and a chat.");
        List<Event> pics = [new() { Title = "A", Image = "https://m/Poster.jpg" }, new() { Title = "B", Image = "https://m/unsplash-43AGGcjA5tA-1200x675.jpg" }, new() { Title = "C", Image = "http://m/x.jpg" }, .. "DEF".Select(c => new Event { Title = c.ToString(), Image = "https://m/filler.jpg" })];
        Sources.OwnPictures(pics); Is("only the event's own picture is kept", string.Join("|", pics.Select(p => p.Image)), "https://m/Poster.jpg|||||");
        Is("climbing", A("wheelchair", "Sheffield Bouldering"), "no");
        Console.WriteLine($"{passed} passed, {failed} failed");
        return failed == 0 ? 0 : 1;
    }
}
