using System.Text.Json;

namespace ComeAlong;

/// Gathers the events once and writes a folder any plain web host can serve, such as GitHub Pages.
/// Run with: dotnet run -- --export site
public static class StaticSite
{
    public static async Task<int> Export(string folder, EventStore store, string root)
    {
        var web = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        var from = Path.Combine(root, "wwwroot"); var data = Path.Combine(folder, "data");
        Directory.CreateDirectory(data);
        foreach (var f in Directory.GetFiles(from)) File.Copy(f, Path.Combine(folder, Path.GetFileName(f)), true);
        // A new address for each publish, so nobody is left with a mix of old and new files.
        var page = Path.Combine(folder, "index.html"); var stamp = DateTime.UtcNow.ToString("yyyyMMddHHmm");
        await File.WriteAllTextAsync(page, System.Text.RegularExpressions.Regex.Replace(await File.ReadAllTextAsync(page), @"(app\.css|app\.js|map\.js)""", $"$1?v={stamp}\""));
        await File.WriteAllTextAsync(Path.Combine(data, "regions.json"), JsonSerializer.Serialize(store.Regions.Select(r => new { r.Id, r.Name, r.Districts }), web));
        foreach (var r in store.Regions)
        {
            var snap = await store.Refresh(r, TimeSpan.FromMinutes(10), CancellationToken.None);
            foreach (var s in snap.Sources) Console.WriteLine($"{r.Id} / {s.Id}: {(s.Ok ? "ok" : "FAILED " + s.Error)}, {s.Count} listings");
            // Never replace a working site with an empty one.
            if (snap.Events.Count == 0) { Console.WriteLine($"No events for {r.Name}, so nothing was published."); return 1; }
            await File.WriteAllTextAsync(Path.Combine(data, r.Id + ".json"), JsonSerializer.Serialize(snap, web));
        }
        return 0;
    }
}
