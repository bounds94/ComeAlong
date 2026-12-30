using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace ComeAlong;

public record Place(double Lat, double Lng);

/// Finds map positions for venues. Only published venue details are sent, never anything about a visitor.
/// Answers, including "not found", are kept in data/places.json so nothing is looked up twice.
public class Geocoder(HttpClient http, IWebHostEnvironment env, ILogger<Geocoder> log)
{
    static readonly Regex PostcodeRx = new(@"\b[A-Z]{1,2}\d{1,2}[A-Z]?\s*\d[A-Z]{2}\b");
    string CacheFile => Path.Combine(env.ContentRootPath, "data", "places.json");

    /// Returns true if any event gained a position.
    public async Task<bool> Locate(List<Event> events, double[] box, CancellationToken ct)
    {
        var known = Load(); var todo = events.Where(e => e.Lat == null && !e.Online).ToList(); var changed = false;

        var codes = todo.Select(Postcode).OfType<string>().Where(p => !known.ContainsKey(p)).Distinct().ToList();
        foreach (var batch in codes.Chunk(100))
            try
            {
                using var r = await http.PostAsJsonAsync("https://api.postcodes.io/postcodes?filter=postcode,longitude,latitude", new { postcodes = batch }, ct);
                r.EnsureSuccessStatusCode();
                using var doc = JsonDocument.Parse(await r.Content.ReadAsStringAsync(ct));
                foreach (var x in doc.RootElement.GetProperty("result").EnumerateArray())
                {
                    var res = x.GetProperty("result");
                    known[x.GetProperty("query").GetString()!] = res.ValueKind == JsonValueKind.Object && res.GetProperty("latitude").ValueKind == JsonValueKind.Number
                        ? new(res.GetProperty("latitude").GetDouble(), res.GetProperty("longitude").GetDouble()) : null;
                }
            }
            catch (Exception e) when (!ct.IsCancellationRequested) { log.LogWarning("Postcode lookup failed: {Message}", e.Message); }

        // Venues with no usable postcode are looked up by name, one a second as OpenStreetMap asks.
        var names = todo.Where(e => Postcode(e) is not { } p || known.GetValueOrDefault(p) == null).Select(Name).OfType<string>().Where(n => !known.ContainsKey(n)).Distinct().Take(80);
        foreach (var name in names)
        {
            try
            {
                var c = CultureInfo.InvariantCulture;
                var url = $"https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=gb&bounded=1&viewbox={string.Join(",", box.Select(b => b.ToString(c)))}&q={Uri.EscapeDataString(name)}";
                using var doc = JsonDocument.Parse(await http.GetStringAsync(url, ct));
                var hit = doc.RootElement.EnumerateArray().FirstOrDefault();
                // A match on a whole suburb or road is not a venue, so leave it off the map.
                known[name] = hit.ValueKind == JsonValueKind.Object && hit.GetProperty("category").GetString() is not ("boundary" or "place" or "highway" or "landuse" or "natural")
                    ? new(double.Parse(hit.GetProperty("lat").GetString()!, c), double.Parse(hit.GetProperty("lon").GetString()!, c)) : null;
            }
            catch (Exception e) when (!ct.IsCancellationRequested) { log.LogWarning("Venue lookup failed, will try again next time: {Message}", e.Message); break; }
            await Task.Delay(1100, ct);
        }

        foreach (var e in todo)
        {
            var exact = Postcode(e) is { } p ? known.GetValueOrDefault(p) : null;
            var at = exact ?? (Name(e) is { } n ? known.GetValueOrDefault(n) : null);
            if (at == null) continue;
            (e.Lat, e.Lng, e.PinByName, changed) = (at.Lat, at.Lng, exact == null, true);
        }
        // One listing often gives the address that another leaves out: "Dore Methodist Church Hall" and "Dore Methodist Church".
        var addressed = events.Where(e => e.Lat != null && !e.PinByName && e.Venue.Length >= 10 && e.Venue.Contains(' ')).DistinctBy(e => e.Venue).OrderByDescending(e => e.Venue.Length).ToList();
        foreach (var e in todo.Where(e => e.Lat == null))
            if (addressed.FirstOrDefault(a => e.Venue.StartsWith(a.Venue, StringComparison.OrdinalIgnoreCase)) is { } same) (e.Lat, e.Lng, changed) = (same.Lat, same.Lng, true);

        Directory.CreateDirectory(Path.GetDirectoryName(CacheFile)!);
        await File.WriteAllTextAsync(CacheFile, JsonSerializer.Serialize(known), ct);
        return changed;
    }

    static string? Postcode(Event e) => PostcodeRx.Match(e.Address) is { Success: true } m ? Regex.Replace(m.Value, @"\s*(\d[A-Z]{2})$", " $1") : null;

    public static string? Name(Event e)
    {
        var v = Regex.Replace(e.Venue, @"\(.*?\)|\s-\s.*$|/.*$|\s+in Sheffield$", "").Trim(' ', ',', '-');
        return v.Length < 5 || Regex.IsMatch(v, @"^(an? |various|the venue|online|sheffield$|rotherham$|(st|saint)\.? \S+$)", RegexOptions.IgnoreCase) ? null : v;
    }

    Dictionary<string, Place?> Load()
    {
        try { return File.Exists(CacheFile) ? JsonSerializer.Deserialize<Dictionary<string, Place?>>(File.ReadAllText(CacheFile))! : []; }
        catch (JsonException) { return []; }
    }
}
