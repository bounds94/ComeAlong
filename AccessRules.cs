using System.Text.RegularExpressions;

namespace ComeAlong;

/// Works out who an event suits. The rule that matters most: never claim access nobody has published.
/// Anything not stated is "ask"; anything judged from the type of activity says so.
public static class AccessRules
{
    public static readonly string[] Needs = ["wheelchair", "walking", "deaf", "hearing", "sight", "dementia", "calm"];

    static Regex R(string p) => new(p, RegexOptions.IgnoreCase | RegexOptions.Compiled);

    static readonly Regex NoStep = R(@"\b(not|no|isn'?t|without)\b[^.]{0,25}(wheelchair|step[- ]?free|level access|lift\b)|steps? only|(?<!not )up(stairs| a flight)");
    static readonly Regex Wheel = R(@"wheelchair[- ](access|user|friendly|space|basketball|tennis|badminton|rugby)|step[- ]?free|level access|\bboccia\b");
    static readonly Regex Strenuous = R(@"climbing|bouldering|\bhik(e|es|ing)\b|scrambl|parkour|\bcaving|tooling|\brun(s|ning)?\b|parkrun|jog|kickabout|football|unicycle|bootcamp|skating|badminton|\bmtb\b|mountain bik");
    static readonly Regex Walk = R(@"\bwalk(s|ing)?\b|ramble|audio tour|walking tour|guided tour");
    static readonly Regex Seated = R(@"chair[- ]based|chair yoga|\bseated\b|chair exercise");
    static readonly Regex Sitdown = R(@"coffee|cuppa|tea and|lunch|caf[eé]|craft|knit|natter|board ?game|bingo|creative writing|book (club|group)|cinema|film|choir|singing|concert|lecture|\btalk\b|friendship|social group|souper|welcome place|warm space|art club|quiz");
    static readonly Regex Bsl = R(@"\bBSL\b|sign language|signed (performance|tour)");
    static readonly Regex Caption = R(@"\bcaption(ed|s|ing)\b|subtitle|speech[- ]to[- ]text");
    static readonly Regex Loop = R(@"(hearing|induction|neck) loop");
    static readonly Regex Listening = R(@"live music|\bgig\b|concert|choir|singing|comedy|stand[- ]up|audio tour|podcast|\btalk\b|lecture|open mic|karaoke|\bdj\b|sounds on|quiz|poetry|spoken word|storytelling|orchestra|\bband\b");
    static readonly Regex Hands = R(@"craft|knit|board ?game|table tennis|painting|drawing|art club|jigsaw|gardening|snooker|curling");
    static readonly Regex AudioDesc = R(@"audio[- ]descri(bed|ption)|touch tour");
    static readonly Regex Sight = R(@"visually impaired|partially sighted|sight loss|\bblind (and|or|people)\b|low vision|braille");
    static readonly Regex Visual = R(@"\bfilm|cinema|screening|exhibition|photograph|life drawing|\bdrawing\b|gallery|painting|audio tour");
    static readonly Regex Heard = R(@"coffee|cuppa|lunch|choir|singing|live music|concert|\btalk\b|lecture|natter|friendship|book club|souper|poetry");
    static readonly Regex Dementia = R(@"dementia|memory (caf[eé]|loss|issues)|alzheimer");
    static readonly Regex Gentle = R(@"tea dance|singing|choir|coffee morning|cuppa|chair[- ]based|friendship|welcome place|natter");
    static readonly Regex Relaxed = R(@"\brelaxed (performance|screening|concert|show|session|tour|cinema)|\(relaxed\)|quiet (hour|session|space)|sensory[- ]friendly|autism[- ]friendly|dementia[- ]friendly");
    static readonly Regex Busy = R(@"club night|\bdj\b|rave|\bgig\b|live music|speed ?quiz|networking|comedy club|stand[- ]up|festival|karaoke|open mic");

    public static void Apply(Event e, Dictionary<string, Access> venue)
    {
        var t = $"{e.Title}. {e.Summary}. {e.Kind.Replace('-', ' ')}. {string.Join(". ", e.AccessLabels)}";
        foreach (var need in Needs)
        {
            var a = Judge(need, t, e.Online);
            // A venue's own published facts fill in what the listing leaves out, but never overrule a problem with the activity.
            if (a.Status is "ask" or "likely" && venue.TryGetValue(need, out var v)) a = v;
            e.Access[need] = a;
        }
    }

    static Access Judge(string need, string t, bool online)
    {
        Access Yes(string w) => new("yes", w);
        Access Likely(string w) => new("likely", w);
        Access No(string w) => new("no", w);
        Access Ask(string w) => new("ask", w);
        switch (need)
        {
            case "wheelchair":
                if (NoStep.IsMatch(t)) return No("The listing suggests there are steps or no lift.");
                if (online) return Yes("Held online, so you join from home.");
                if (Wheel.IsMatch(t)) return Yes("The listing mentions wheelchair or step-free access.");
                if (Strenuous.IsMatch(t)) return No("An active session, with no wheelchair access mentioned.");
                if (Walk.IsMatch(t)) return No("A walk or tour, with no step-free route mentioned.");
                return Ask("The listing does not say if there is step-free access.");
            case "walking":
                if (online) return Yes("Held online, so you join from home.");
                if (Seated.IsMatch(t)) return Yes("The listing says it is seated or chair-based.");
                if (Strenuous.IsMatch(t)) return No("A physically active session.");
                if (Walk.IsMatch(t)) return No("Involves walking.");
                if (Sitdown.IsMatch(t)) return Likely("This sort of event is usually sitting down.");
                return Ask("The listing does not say how much standing or walking there is.");
            case "deaf":
                if (Bsl.IsMatch(t)) return Yes("British Sign Language is mentioned.");
                if (Caption.IsMatch(t)) return Yes("Captions are shown. No sign language is mentioned.");
                if (Listening.IsMatch(t)) return No("Relies on listening, with no signing or captions mentioned.");
                if (Hands.IsMatch(t)) return Likely("A hands-on activity. Ask if anyone there signs.");
                return Ask("No signing or captions are mentioned.");
            case "hearing":
                if (Caption.IsMatch(t)) return Yes("Captions are shown.");
                if (Loop.IsMatch(t)) return Yes("A hearing loop is mentioned.");
                if (Hands.IsMatch(t)) return Likely("A hands-on activity.");
                if (Listening.IsMatch(t)) return Ask("Relies on listening. Ask about a hearing loop.");
                return Ask("No hearing loop is mentioned.");
            case "sight":
                if (AudioDesc.IsMatch(t)) return Yes("Audio description is offered.");
                if (Sight.IsMatch(t)) return Yes("Set up for people with sight loss.");
                if (Visual.IsMatch(t)) return No("Very visual, with no audio description mentioned.");
                if (Heard.IsMatch(t)) return Likely("Mostly talking and listening.");
                return Ask("No support for sight loss is mentioned.");
            case "dementia":
                if (Dementia.IsMatch(t)) return Yes("Described as being for, or friendly to, people with dementia.");
                if (Busy.IsMatch(t) || Strenuous.IsMatch(t)) return No("Likely to be busy, fast or physically demanding.");
                if (Relaxed.IsMatch(t) || Gentle.IsMatch(t)) return Likely("A gentle or relaxed activity. Ask about dementia support.");
                return Ask("Dementia support is not mentioned.");
            default:
                if (Relaxed.IsMatch(t)) return Yes("Described as relaxed, quiet or dementia friendly.");
                if (Busy.IsMatch(t)) return No("Likely to be loud or crowded.");
                if (Hands.IsMatch(t) || Gentle.IsMatch(t)) return Likely("Usually a small, gentle group.");
                return Ask("The listing does not say how busy it gets.");
        }
    }
}
