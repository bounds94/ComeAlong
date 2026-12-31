# Come Along

Real local events for older and disabled people, starting with Sheffield. Double-click `Start Come Along.cmd`, or run `dotnet run -c Release --urls http://localhost:5210`. Rule checks: `dotnet run -- --selftest`.

## How it works
- Listings are gathered at start-up and every 12 hours, and saved in `data/`. If one site fails, its last good listings are kept and the page says so.
- Each event gets a rating per need: **Yes** (the organiser says so), **Probably** (judged from the type of activity), **Ask first** (nothing published) or **Not suited**. The rules are in `AccessRules.cs`.
- Map pins come from published coordinates, then postcodes (postcodes.io), then venue names (OpenStreetMap). Answers are kept in `data/places.json`. Venues that cannot be placed stay in the list only. Map pictures load from OpenStreetMap, whose free server is only for light use, so choose a paid tile service before a public launch.
- New visitors start with a short profile. Age and gender are only compared with what a listing says about who it is for. Interests change the order and never hide anything.
- Every event has its own address (`#event/id`) that can be shared. Ids stay the same between gathers unless the title, date, time or venue changes.
- Event pictures load straight from Sheffield Events, with a credit and link on the event page. Stock photos and shared fillers are skipped (`Sources.OwnPictures`). Pictures belong to whoever submitted them, so remove one if asked.
- Log out and the password work on the device only. Logging out encrypts the profile, picture and calendar with a key made from the password (PBKDF2, AES-GCM). Nobody can reset a forgotten password. Logging in from another device would need a server with accounts.
- Health answers need explicit consent first (`askHealth` in `app.js`). The choice, its date and its version are kept in the profile. Change the `HEALTH` wording and raise `HEALTH_V` whenever storage or sharing changes, such as moving accounts online, so everyone is asked again.
- Profiles and saved events stay in the visitor's browser. The server never receives them.

## Publishing
GitHub gathers the events and publishes the site twice a day (`.github/workflows/site.yml`). In the repository, set Settings, Pages, Source to **GitHub Actions**. `dotnet run -- --export site` makes the same folder on a PC. GitHub pauses the timer after 60 days with no changes to the repository.

## Adding a town
Copy `regions/sheffield.json`, change the id, name and sources. `sitemap-jsonld` works on any site that publishes schema.org events. `page-watch` reads a schedule from one sentence. A new page layout needs a new reader in `Sources.cs`.

## Switched off
Sheffield Theatres (`"enabled": false`) refuses automated requests. Ask them for permission or a feed before turning it on.

## Before putting it online
- Ask each organiser if they are happy to be listed, and agree how they can correct or remove an entry. Some phone numbers belong to volunteers.
- Host it over HTTPS. Alerts when the app is closed need a push or email service, which is not built.
- Test it with older and disabled people, including screen reader users.
