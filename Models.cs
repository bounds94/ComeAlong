namespace ComeAlong;

/// Status is one of: yes (the listing says so), likely (judged from the type of activity),
/// ask (nothing published), no (probably unsuitable). Why is shown to the user.
public record Access(string Status, string Why);

public class Event
{
    public string Id { get; set; } = "";
    public string Title { get; set; } = "";
    public string Summary { get; set; } = "";
    /// yyyy-MM-dd, or null for a group whose dates are not published.
    public string? Date { get; set; }
    public string? Start { get; set; }
    public string? End { get; set; }
    /// The organiser's own words for when it runs, when we worked the dates out from a pattern.
    public string? Pattern { get; set; }
    public string Venue { get; set; } = "";
    public string Address { get; set; } = "";
    public string District { get; set; } = "";
    public bool Online { get; set; }
    public double? Lat { get; set; }
    public double? Lng { get; set; }
    /// The pin came from looking up the venue name, so may be less exact.
    public bool PinByName { get; set; }
    /// free, paid or unknown. Never guessed.
    public string Price { get; set; } = "unknown";
    public string PriceText { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Url { get; set; } = "";
    /// The page we found it on, when that is not the organiser's own, and where to book.
    public string Listing { get; set; } = "";
    public string Tickets { get; set; } = "";
    /// The event's own picture, shown straight from the listing site and credited to it. Never a stock photo.
    public string Image { get; set; } = "";
    public string SourceId { get; set; } = "";
    public string SourceName { get; set; } = "";
    public string Kind { get; set; } = "other";
    /// Run by, or clearly aimed at, older or disabled people, or a gentle social group.
    public bool Core { get; set; }
    public string? CheckNote { get; set; }
    public List<string> AccessLabels { get; set; } = [];
    public Dictionary<string, Access> Access { get; set; } = [];
}

public class Region
{
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    /// Plain names for postcode areas, for example "S6": "Hillsborough".
    public Dictionary<string, string> Districts { get; set; } = [];
    public int DaysAhead { get; set; } = 35;
    /// West, north, east, south. Venue names are only looked up inside this box.
    public double[] Box { get; set; } = [-8.2, 60.9, 1.8, 49.8];
    public List<Source> Sources { get; set; } = [];
}

public class Source
{
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    /// Which reader to use. See Sources.cs.
    public string Type { get; set; } = "";
    public string Url { get; set; } = "";
    /// Sources in the same family repeat each other, so are merged more eagerly.
    public string? Family { get; set; }
    public bool Core { get; set; }
    public string? Phone { get; set; }
    public string? Price { get; set; }
    public List<string> AccessLabels { get; set; } = [];
    public List<Venue> Venues { get; set; } = [];
    public List<Watch> Watch { get; set; } = [];
    /// Shown on every event from this source, for example when people need to register first.
    public string? Note { get; set; }
    /// Set to false when a site does not allow automated reading.
    public bool Enabled { get; set; } = true;
    public int MaxPages { get; set; } = 10;
}

/// Match is looked for in the listing's text; the first hit supplies the address and known access facts.
public class Venue
{
    public string Match { get; set; } = "";
    public string Name { get; set; } = "";
    public string Address { get; set; } = "";
    public string? Phone { get; set; }
    public Dictionary<string, Access> Access { get; set; } = [];
}

/// One sentence on a page to read a schedule from.
public class Watch
{
    public string Find { get; set; } = "";
    public string Title { get; set; } = "";
    public string Venue { get; set; } = "";
    public string Address { get; set; } = "";
    public string? Phone { get; set; }
    public string? Price { get; set; }
    public string PriceText { get; set; } = "";
    public string Summary { get; set; } = "";
}

public record SourceStatus(string Id, string Name, string Url, bool Ok, int Count, string? Error, DateTimeOffset? LastGood);

public class Snapshot
{
    public string Region { get; set; } = "";
    public string RegionName { get; set; } = "";
    public DateTimeOffset Updated { get; set; }
    public List<Event> Events { get; set; } = [];
    /// Real groups whose dates are not published, so they cannot go on a calendar.
    public List<Event> Groups { get; set; } = [];
    public List<SourceStatus> Sources { get; set; } = [];
}
