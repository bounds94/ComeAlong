using System.Net;
using ComeAlong;

if (args.Contains("--selftest")) return SelfTest.Run();

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddHttpClient<Sources>(c =>
{
    c.Timeout = TimeSpan.FromSeconds(45);
    c.DefaultRequestHeaders.UserAgent.ParseAdd("Mozilla/5.0 (compatible; ComeAlongEvents/0.1)");
}).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AutomaticDecompression = DecompressionMethods.All });
builder.Services.AddHttpClient<Geocoder>(c =>
{
    c.Timeout = TimeSpan.FromSeconds(20);
    c.DefaultRequestHeaders.UserAgent.ParseAdd("ComeAlongEvents/0.1 (local community events app)");
});
builder.Services.AddSingleton<EventStore>();
builder.Services.AddHostedService<Refresher>();
builder.Services.AddResponseCompression();

var app = builder.Build();
app.UseResponseCompression();
app.Use((ctx, next) =>
{
    var h = ctx.Response.Headers;
    h["Content-Security-Policy"] = "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data: https://tile.openstreetmap.org; frame-ancestors 'self'";
    h["X-Content-Type-Options"] = "nosniff";
    h["Referrer-Policy"] = "strict-origin-when-cross-origin";
    h["Cache-Control"] = "no-cache";
    return next();
});
app.UseDefaultFiles();
app.UseStaticFiles();

app.MapGet("/api/regions", (EventStore s) => s.Regions.Select(r => new { r.Id, r.Name }));
app.MapGet("/api/events", (string region, EventStore s) => s.Get(region) is { } snap
    ? Results.Ok(new { today = EventStore.Today.ToString("yyyy-MM-dd"), snap.Region, snap.RegionName, snap.Updated, snap.Events, snap.Groups, snap.Sources })
    : s.Regions.Any(r => r.Id == region) ? Results.StatusCode(503) : Results.NotFound());
// At most one real fetch every 10 minutes, however often this is pressed.
app.MapPost("/api/refresh", async (string region, EventStore s, CancellationToken ct) =>
    s.Regions.FirstOrDefault(r => r.Id == region) is { } r ? Results.Ok(new { (await s.Refresh(r, TimeSpan.FromMinutes(10), ct)).Updated }) : Results.NotFound());

app.Run();
return 0;
