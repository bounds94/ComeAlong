"use strict";
const NEEDS = {
  wheelchair: ["I use a wheelchair or scooter", "Wheelchair"], walking: ["I can't walk or stand for long", "Not much walking"],
  deaf: ["I am Deaf or use sign language", "Deaf"], hearing: ["I am hard of hearing", "Hard of hearing"],
  sight: ["I am blind or have sight loss", "Sight loss"], dementia: ["Dementia or memory problems", "Dementia"], calm: ["I need somewhere calm and quiet", "Calm and quiet"]
};
const WORDS = { yes: "Yes", likely: "Probably", ask: "Ask first", no: "Not suited" };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DEFAULT = { set: false, region: "sheffield", needs: [], days: [], parts: [], districts: [], freeOnly: false, sureOnly: false, wide: false, alerts: false, size: "normal", look: "light" };

// Everything personal stays in this browser. Nothing here is ever sent to the server.
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { say("Your browser would not save that."); } };
let me = { ...DEFAULT, ...load("me", {}) }, going = load("going", {}), data = null, regions = [];
let view = "week", fresh = [], picked = null, month = null, shown = 20;
let find = { q: "", when: "", day: "", price: "", need: "profile" }, asMap = false, mapAt = null, map = null;
const main = document.getElementById("main");

function h(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k in n && k !== "list" && typeof v !== "string") n[k] = v;
    else n.setAttribute(k === "className" ? "class" : k, v === true ? "" : v);
  }
  n.append(...kids.flat(9).filter(x => x != null && x !== false && x !== ""));
  return n;
}
let sayT; function say(t) { const s = document.getElementById("status"); s.textContent = t; clearTimeout(sayT); sayT = setTimeout(() => s.textContent = "", 6000); }

// Dates are plain yyyy-mm-dd strings, handled at midday UTC so clocks changing never shifts a day.
const D = s => new Date(s + "T12:00:00Z"), iso = d => d.toISOString().slice(0, 10);
const add = (s, n) => { const d = D(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const fmt = (s, o) => D(s).toLocaleDateString("en-GB", { timeZone: "UTC", ...o });
const longDay = s => fmt(s, { weekday: "long", day: "numeric", month: "long" });
const dayName = s => s === data.today ? "Today, " + longDay(s) : s === add(data.today, 1) ? "Tomorrow, " + longDay(s) : longDay(s);
const clock = t => { const [a, b] = t.split(":").map(Number); return a === 12 && !b ? "12 noon" : `${a % 12 || 12}${b ? "." + String(b).padStart(2, "0") : ""}${a < 12 ? "am" : "pm"}`; };
const times = e => !e.start ? "Time not listed" : clock(e.start) + (e.end ? " to " + clock(e.end) : "");
const part = e => !e.start ? null : e.start < "12:00" ? "morning" : e.start < "17:00" ? "afternoon" : "evening";
const safe = u => /^https?:\/\//i.test(u) ? u : null;

function fits(e, needs) {
  return needs.every(n => { const s = e.access[n]?.status ?? "ask"; return s !== "no" && !(me.sureOnly && s === "ask"); });
}
// Hide what has already finished today, allowing two hours when no end time is given.
function over(e) {
  if (!e.date || e.date > data.today || !e.start) return e.date ? e.date < data.today : false;
  const now = new Date().toLocaleTimeString("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit" });
  const end = e.end > e.start ? e.end : e.start >= "22:00" ? "23:59" : String(+e.start.slice(0, 2) + 2).padStart(2, "0") + e.start.slice(2);
  return end < now;
}
function matches(e, needs = me.needs) {
  if (over(e)) return false;
  if (!me.wide && !e.core) return false;
  if (!fits(e, needs)) return false;
  if (me.freeOnly && e.price !== "free") return false;
  if (e.date && me.days.length && !me.days.includes(D(e.date).getUTCDay())) return false;
  const p = part(e); if (me.parts.length && p && !me.parts.includes(p)) return false;
  if (me.districts.length && !e.online && e.district && !me.districts.includes(e.district)) return false;
  return true;
}
// All-day drop-ins run every day, so they come after events with a set time.
const score = e => (e.kind === "drop-in" ? -1 : 0) + me.needs.reduce((t, n) => t + ({ yes: 2, likely: 1 }[e.access[n]?.status] || 0), 0);

// ---------- Event card ----------
function card(e, opts = {}) {
  const url = safe(e.url), needs = me.needs.length ? me.needs : Object.keys(NEEDS), on = !!going[e.id];
  const access = list => h("ul", { className: "access" }, list.map(n => { const a = e.access[n] || { status: "ask", why: "" }; return h("li", null, h("span", { className: "tag " + a.status }, WORDS[a.status]), h("span", null, h("b", null, NEEDS[n][1] + ": "), a.why)); }));
  const place = [e.venue, e.address && !e.address.toLowerCase().startsWith((e.venue || "?").toLowerCase()) ? e.address : e.venue ? e.address.slice(e.venue.length).replace(/^[\s,]+/, "") : e.address].filter(Boolean).join(", ");
  const others = Object.keys(NEEDS).filter(n => !needs.includes(n));
  return h("article", { className: "card" + (on ? " going" : ""), "aria-label": e.title },
    e.date && h("p", { className: "when" }, (opts.day ? dayName(e.date) + ". " : "") + times(e)),
    h("h3", null, e.title), on && h("p", null, h("b", null, "You are going")),
    h("p", { className: "meta" }, e.online ? "Online" : place || "See the organiser's page for where"),
    h("p", { className: "meta" }, h("b", null, e.price === "free" ? (e.priceText || "Free") : e.priceText || "Price not listed")),
    e.summary && h("p", null, e.summary), !e.date && e.pattern && h("p", null, "When: " + e.pattern),
    opts.more ? h("p", { className: "meta" }, `Also on ${opts.more} more ${opts.more === 1 ? "date" : "dates"}`) : null,
    e.checkNote && h("p", { className: "note" }, e.checkNote),
    me.needs.length ? h("div", { className: "chips" }, needs.map(n => h("span", { className: "tag " + (e.access[n]?.status || "ask") }, `${NEEDS[n][1]}: ${WORDS[e.access[n]?.status || "ask"].toLowerCase()}`))) : null,
    h("details", null, h("summary", null, "Access details"), access(me.needs.length ? [...needs, ...others] : needs),
      h("p", null, "“Yes” comes from the organiser. “Probably” is our guess from the type of event. Please check before you travel.")),
    h("div", { className: "row" },
      e.date && h("button", { className: on ? "" : "main", onclick: () => toggle(e) }, on ? "I can't go now" : "I'd like to go"),
      e.phone && h("a", { href: "tel:" + e.phone.replace(/\s/g, "") }, "Ring " + e.phone),
      url && h("a", { href: url, target: "_blank", rel: "noopener noreferrer" }, "Organiser's page"),
      h("button", { className: "plain", onclick: () => invite(e) }, "Invite a friend"),
      "speechSynthesis" in window && h("button", { className: "plain", onclick: () => read(e) }, "Read aloud"),
      on && e.date && h("button", { className: "plain", onclick: () => ics(e) }, "Add to phone calendar")),
    h("p", { className: "meta" }, h("small", null, "Listed by " + e.sourceName)));
}
function toggle(e) {
  if (going[e.id]) { delete going[e.id]; say("Removed from your calendar."); } else { going[e.id] = e; say(`Added to your calendar: ${e.title}, ${longDay(e.date)}.` + (e.checkNote ? " Remember to check it is on." : "")); }
  save("going", going); const y = scrollY, open = document.getElementById("map") ? picks : []; draw();
  // Keep the same venue open beside the map.
  if (open.length) { const same = places(mapEvents).filter(p => open.some(o => o.lat === p.lat && o.lng === p.lng)); if (same.length) pickPlace(same); }
  scrollTo({ top: y, behavior: "instant" });
}
const plain = e => `${e.title}. ${e.date ? longDay(e.date) + ". " + times(e) : e.pattern || ""}. ${e.online ? "Online" : [e.venue, e.address].filter(Boolean).join(", ")}. ${e.priceText || (e.price === "free" ? "Free" : "Price not listed")}.`;
async function invite(e) {
  const text = `Would you like to come along with me? ${plain(e)} ${safe(e.url) || ""}`;
  try { if (navigator.share) await navigator.share({ title: e.title, text }); else { await navigator.clipboard.writeText(text); say("Invitation copied. Paste it into a message or email."); } }
  catch (x) { if (x.name !== "AbortError") say("Sorry, that could not be shared."); }
}
function read(e) {
  if (speechSynthesis.speaking) return speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(`${plain(e)} ${e.summary} ${me.needs.map(n => `${NEEDS[n][1]}: ${WORDS[e.access[n].status]}. ${e.access[n].why}`).join(" ")} ${e.checkNote || ""}`);
  u.lang = "en-GB"; u.rate = .9; speechSynthesis.speak(u);
}
function ics(e) {
  const esc = s => String(s || "").replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n"), d = e.date.replace(/-/g, "");
  const at = t => `;TZID=Europe/London:${d}T${t.replace(":", "")}00`;
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Come Along//EN", "BEGIN:VEVENT", `UID:${e.id}@comealong`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`,
    e.start ? "DTSTART" + at(e.start) : `DTSTART;VALUE=DATE:${d}`, e.start && e.end && e.end > e.start ? "DTEND" + at(e.end) : null, `SUMMARY:${esc(e.title)}`, `LOCATION:${esc([e.venue, e.address].filter(Boolean).join(", "))}`,
    `DESCRIPTION:${esc([e.summary, e.checkNote, e.phone && "Phone " + e.phone, e.url].filter(Boolean).join("\n"))}`, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Tomorrow", "TRIGGER:-P1D", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].filter(Boolean);
  const a = h("a", { href: URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" })), download: "come-along.ics" });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- Screens ----------
function byDay(list) {
  const out = []; let last;
  for (const e of list) { if (e.date !== last) out.push(h("h2", null, dayName(last = e.date))); out.push(card(e)); }
  return out;
}
function week() {
  const end = add(data.today, 6), mine = Object.values(going).filter(e => !over(e) && e.date <= end).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const all = data.events.filter(e => e.date <= end && matches(e)), days = [...new Set(all.map(e => e.date))];
  // A few a day is easier to take in than everything at once. The best supported come first.
  const some = days.flatMap(d => all.filter(e => e.date === d && !going[e.id]).sort((a, b) => score(b) - score(a)).slice(0, 4).sort((a, b) => (a.start || "99").localeCompare(b.start || "99")));
  return [h("h1", null, "What's on this week"),
    h("p", null, me.set ? summary() : "Friendly events and groups near you. Set up your profile to see the ones that suit you."),
    h("div", { className: "row" }, h("button", { className: me.set ? "" : "main", onclick: () => go("profile") }, me.set ? "Change my profile" : "Set up my profile")),
    fresh.length ? h("section", { className: "box" }, h("h3", null, fresh.length === 1 ? "1 new event suits you" : `${fresh.length} new events suit you`), fresh.slice(0, 3).map(e => card(e, { day: true })), h("button", { onclick: () => { fresh = []; draw(); } }, "I've seen these")) : null,
    mine.length ? [h("h2", null, "You are going to"), mine.map(e => card(e, { day: true }))] : null,
    some.length ? byDay(some) : h("p", { className: "box" }, "Nothing matches your profile this week. Try choosing more days, or look at Find events."),
    h("div", { className: "row" }, h("button", { className: "main", onclick: () => go("find") }, `See all ${all.length} events this week and more`))];
}
function summary() {
  const n = me.needs.map(x => NEEDS[x][1].toLowerCase()), d = me.days.length ? [1, 2, 3, 4, 5, 6, 0].filter(x => me.days.includes(x)).map(x => DAYS[x]).join(", ") : "any day";
  return `Showing ${me.freeOnly ? "free " : ""}events for: ${n.join(", ") || "everyone"}. Days: ${d}.`;
}
function pick(id, label, value, opts, change) {
  return h("div", null, h("label", { for: id }, label), h("select", { id, onchange: e => change(e.target.value) }, opts.map(([v, t]) => h("option", { value: v, selected: v === value }, t))));
}
function findList() {
  const words = find.q.toLowerCase().split(/\s+/).filter(Boolean), needs = find.need === "profile" ? me.needs : find.need ? [find.need] : [];
  const ok = e => (find.need === "profile" ? matches(e) : (me.wide || e.core) && !over(e) && fits(e, needs)) && (!find.price || e.price === find.price) && words.every(w => `${e.title} ${e.summary} ${e.venue} ${e.address} ${e.kind}`.toLowerCase().includes(w));
  const until = find.when === "today" ? data.today : find.when === "week" ? add(data.today, 6) : "9999";
  return { dated: data.events.filter(e => ok(e) && e.date <= until && (!find.day || String(D(e.date).getUTCDay()) === find.day)), groups: data.groups.filter(ok) };
}
function results() {
  const { dated, groups } = findList(), n = dated.length;
  const flip = v => () => { if (asMap === v) return; asMap = v; refreshFind(); document.querySelector(".switch [aria-pressed=true]").focus(); };
  const bar = h("div", { className: "bar" }, h("p", { role: "status" }, h("b", null, `${n} ${n === 1 ? "event" : "events"}`)),
    h("div", { className: "switch", role: "group", "aria-label": "Show events as" }, h("button", { "aria-pressed": String(!asMap), onclick: flip(false) }, "List"), h("button", { "aria-pressed": String(asMap), onclick: flip(true) }, "Map")));
  if (asMap) return [bar, mapView(dated)];
  return [bar, byDay(dated.slice(0, shown)),
    dated.length > shown ? h("div", { className: "row" }, h("button", { className: "main", onclick: () => { shown += 20; refreshFind(); } }, "Show more events")) : null,
    groups.length ? [h("h2", null, "Regular groups to ask about"), h("p", null, "These are real groups, but they do not publish their dates."), groups.map(e => card(e))] : null];
}
function refreshFind() { document.getElementById("results").replaceChildren(...results().flat(9).filter(Boolean));  startMap(); }
function finder() {
  const set = k => v => { find[k] = v; shown = 20; refreshFind(); };
  return [h("h1", null, "Find events"), h("div", { className: "box filters" },
    h("div", null, h("label", { for: "q" }, "Search, for example coffee or music"), h("input", { id: "q", type: "search", value: find.q, oninput: e => set("q")(e.target.value) })),
    pick("fwhen", "When", find.when, [["", "Next five weeks"], ["today", "Today"], ["week", "Next 7 days"]], set("when")),
    pick("fday", "Day", find.day, [["", "Any day"], ...[1, 2, 3, 4, 5, 6, 0].map(d => [String(d), DAYS[d]])], set("day")),
    pick("fprice", "Cost", find.price, [["", "Free and paid"], ["free", "Free only"], ["paid", "Paid only"]], set("price")),
    pick("fneed", "Suitable for", find.need, [["profile", "My profile"], ["", "Show everything"], ...Object.entries(NEEDS).map(([k, v]) => [k, v[1]])], set("need"))),
    h("div", { id: "results" }, results())];
}
// ---------- Map ----------
let mapEvents = [], picks = [];
function places(list) {
  const by = new Map();
  for (const e of list) { if (e.lat == null) continue; const k = e.lat.toFixed(4) + e.lng.toFixed(4); if (!by.has(k)) by.set(k, { lat: e.lat, lng: e.lng, name: e.venue || e.address || e.title, events: [] }); by.get(k).events.push(e); }
  // A weekly group is one thing to go to, not five, so count each title once per venue.
  return [...by.values()].map(p => ({ ...p, count: new Set(p.events.map(e => e.title)).size, mine: p.events.some(e => going[e.id]) }));
}
function mapView(list) {
  mapEvents = list; picks = []; const lost = new Set(list.filter(e => e.lat == null).map(e => e.title)).size;
  const btn = (label, text, act) => h("button", { type: "button", "aria-label": label, onclick: () => map && act() }, text);
  return [h("div", { className: "mapwrap" }, h("div", { id: "map", className: "map", tabindex: "0", role: "group", "aria-label": "Map of events. Arrow keys move it, plus and minus zoom. The list has the same events." },
      h("div", { className: "mapctl" }, btn("Zoom in", "+", () => map.zoom(1)), btn("Zoom out", "−", () => map.zoom(-1))),
      h("button", { type: "button", className: "mapctl mapall", onclick: () => map?.all() }, "Show all"),
      h("div", { className: "credit" }, "© ", h("a", { href: "https://www.openstreetmap.org/copyright", target: "_blank", rel: "noopener noreferrer" }, "OpenStreetMap"))),
    h("div", { id: "side", className: "side", "aria-live": "polite" }, h("p", { className: "box" }, "Choose a pin to see what is on there. The number shows how many different events there are."))),
    lost ? h("p", { className: "meta" }, `${lost} ${lost === 1 ? "event is" : "events are"} online or have no exact address, so ${lost === 1 ? "it is" : "they are"} only in the list.`) : null];
}
function pickPlace(chosen) {
  picks = chosen;
  const out = chosen.flatMap(p => { const by = new Map(); for (const e of p.events) by.set(e.title, [...(by.get(e.title) || []), e]); return [h("h2", null, p.name), p.events[0].pinByName ? h("p", { className: "meta" }, "Pin placed using the venue name. Please check the address.") : null, [...by.values()].map(l => card(l[0], { day: true, more: l.length - 1 }))]; });
  const side = document.getElementById("side"); side.replaceChildren(...out.flat(9).filter(Boolean)); side.scrollTop = 0;
  if (side.getBoundingClientRect().top > innerHeight * .75) side.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
function startMap() {
  const el = document.getElementById("map"); if (!el) { map = null; return; }
  map = makeMap(el, places(mapEvents), mapAt, pickPlace, at => mapAt = at); map.start();
}
function calendar() {
  month ??= data.today.slice(0, 7); picked ??= data.today;
  const first = month + "-01", lead = (D(first).getUTCDay() + 6) % 7, count = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).getUTCDate();
  const last = data.events.at(-1)?.date ?? data.today, suits = data.events.filter(e => matches(e)), cells = [];
  for (let i = 0; i < lead; i++) cells.push(h("span", { "aria-hidden": "true" }));
  for (let i = 1; i <= count; i++) {
    const d = `${month}-${String(i).padStart(2, "0")}`, n = suits.filter(e => e.date === d).length, mine = Object.values(going).filter(e => e.date === d).length;
    if (!mine && (d < data.today || d > last)) { cells.push(h("span", null, i)); continue; }
    cells.push(h("button", { className: mine ? "mine" : "", "aria-pressed": String(d === picked), "aria-label": `${longDay(d)}. ${n} events suit you.${mine ? ` You are going to ${mine}.` : ""}`, onclick: () => { picked = d; draw(); document.getElementById("day").focus(); } }, i, h("small", null, mine ? "★" : n ? [n, h("i", null, n === 1 ? " event" : " events")] : "")));
  }
  const move = n => () => { const d = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5) - 1 + n, 1, 12)); month = iso(d).slice(0, 7); draw(); };
  const mine = Object.values(going).filter(e => e.date === picked), rest = suits.filter(e => e.date === picked && !going[e.id]);
  return [h("h1", null, fmt(first, { month: "long", year: "numeric" })),
    h("div", { className: "row" }, h("button", { onclick: move(-1), disabled: month <= data.today.slice(0, 7) }, "Previous month"), h("button", { onclick: move(1), disabled: month >= last.slice(0, 7) }, "Next month")),
    h("div", { className: "cal" }, ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => h("b", { "aria-hidden": "true" }, d)), cells),
    h("h2", { id: "day", tabindex: "-1" }, dayName(picked)),
    mine.map(e => card(e)), rest.map(e => card(e)), !mine.length && !rest.length ? h("p", { className: "box" }, "Nothing that suits you is listed for this day.") : null];
}
function profile() {
  const upd = (k, v) => { me[k] = v; me.set = true; save("me", me); looks(); seen(true); };
  const many = (k, v, label) => h("label", { className: "opt" }, h("input", { type: "checkbox", checked: me[k].includes(v), onchange: e => upd(k, e.target.checked ? [...me[k], v] : me[k].filter(x => x !== v)) }), h("span", null, label));
  const one = (k, v, label) => h("label", { className: "opt" }, h("input", { type: "radio", name: k, checked: me[k] === v, onchange: () => upd(k, v) }), h("span", null, label));
  const flag = (k, label) => h("label", { className: "opt" }, h("input", { type: "checkbox", checked: me[k], onchange: e => upd(k, e.target.checked) }), h("span", null, label));
  const set = (title, hint, ...o) => h("fieldset", null, h("legend", null, title), hint && h("p", null, hint), h("div", { className: "opts" }, o));
  const areas = [...new Set(data.events.filter(e => e.core || me.wide).map(e => e.district).filter(Boolean))].sort((a, b) => a.slice(1) - b.slice(1));
  return [h("h1", null, "My profile"), h("p", null, "Choose what applies to you. It saves as you go, and stays on this device. We never see it."),
    regions.length > 1 ? pick("region", "Where do you live?", me.region, regions.map(r => [r.id, r.name]), async v => { upd("region", v); await getData(); draw(); }) : null,
    set("What should we take into account?", "We hide events that are not suited to you.", Object.entries(NEEDS).map(([k, v]) => many("needs", k, v[0]))),
    set("Which days suit you?", "Leave blank for any day.", [1, 2, 3, 4, 5, 6, 0].map(d => many("days", d, DAYS[d]))),
    set("What time of day?", "Leave blank for any time.", many("parts", "morning", "Morning"), many("parts", "afternoon", "Afternoon"), many("parts", "evening", "Evening")),
    h("details", null, h("summary", null, "Which areas can you get to?"), set("Postcode areas", "Leave blank for anywhere. Events with no postcode listed are still shown.", areas.map(a => many("districts", a, a)))),
    set("What to show", null, flag("freeOnly", "Only events listed as free"), flag("sureOnly", "Only events we have access information for"), flag("wide", "Include all other events across the city")),
    set("Alerts", null, h("label", { className: "opt" }, h("input", { type: "checkbox", checked: me.alerts, onchange: async e => {
      const box = e.target; if (box.checked && (!("Notification" in window) || await Notification.requestPermission() !== "granted")) { box.checked = false; say("Your browser has not allowed alerts. New events will still show on This week."); return; }
      upd("alerts", box.checked); if (box.checked) { say("Alerts are on while Come Along is open."); remind(); } } }), h("span", null, "Tell me about new events that suit me, and remind me the day before")),
      h("p", null, "Alerts work while Come Along is open. For a reminder that always works, use “Add to phone calendar” on an event.")),
    set("Size of writing", null, one("size", "normal", "Normal"), one("size", "large", "Large"), one("size", "huge", "Very large")),
    set("Colours", null, one("look", "light", "Dark writing on white"), one("look", "dark", "White writing on dark"), one("look", "contrast", "Yellow on black")),
    h("div", { className: "row" }, h("button", { className: "main", onclick: () => go("week") }, "Show my events"),
      h("button", { onclick: () => { if (!confirm("Clear your profile and saved events from this device?")) return; ["me", "going", "seen"].forEach(k => localStorage.removeItem(k)); me = { ...DEFAULT }; going = {}; fresh = []; looks(); draw(); say("Cleared."); } }, "Clear everything"))];
}

// ---------- Alerts ----------
function seen(quiet) {
  const ids = data.events.filter(e => matches(e)).map(e => e.id), old = load("seen", null);
  if (old && !quiet && me.set) { const s = new Set(old); fresh = data.events.filter(e => matches(e) && !s.has(e.id) && e.date <= add(data.today, 27)); }
  // Every current event counts as seen, so changing the profile does not set off a flood of "new" ones.
  save("seen", data.events.map(e => e.id)); return ids;
}
async function notify(title, body) {
  if (!me.alerts || !("Notification" in window) || Notification.permission !== "granted") return;
  const sw = await navigator.serviceWorker?.getRegistration(); if (sw) sw.showNotification(title, { body, icon: "icon.svg" }); else new Notification(title, { body, icon: "icon.svg" });
}
function remind() {
  const t = add(data.today, 1), done = load("reminded", []);
  for (const e of Object.values(going)) if (e.date === t && !done.includes(e.id)) { notify("Tomorrow: " + e.title, `${times(e)}. ${e.venue}. ${e.checkNote || ""}`); done.push(e.id); }
  save("reminded", done.slice(-50));
}
async function getData() {
  const r = await fetch("data/" + encodeURIComponent(me.region) + ".json", { cache: "no-cache" });
  if (r.status === 503) return false; if (!r.ok) throw Error("The events could not be loaded.");
  data = await r.json();
  data.today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" }); return true;
}
async function poll() {
  try {
    const was = data.updated, day = data.today; await getData(); remind(); if (data.today !== day && view === "week") draw(); if (data.updated === was) return;
    seen(); if (fresh.length) notify(fresh.length === 1 ? "A new event suits you" : `${fresh.length} new events suit you`, fresh.slice(0, 3).map(e => e.title).join(", "));
    if (view === "week") draw();
  } catch { /* offline: keep showing what we have and try again next time */ }
}

// ---------- Frame ----------
function looks() { document.documentElement.dataset.size = me.size; document.documentElement.dataset.look = me.look; }
function draw() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  main.replaceChildren(...({ week, find: finder, calendar, profile }[view]()).flat(9).filter(Boolean));
  startMap();
  document.querySelectorAll("nav button").forEach(b => b.dataset.view === view ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  document.getElementById("place").textContent = "in " + data.regionName;
  const bad = data.sources.filter(s => !s.ok);
  document.getElementById("foot").replaceChildren(
    h("p", null, `Events last gathered ${new Date(data.updated).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}. Details can change, so please check with the organiser.`),
    bad.length ? h("p", null, `We could not reach ${bad.map(s => s.name).join(", ")} last time, so those listings may be out of date.`) : "",
    h("p", null, "Listings from: ", data.sources.map((s, i) => [i ? ", " : "", h("a", { href: safe(s.url), target: "_blank", rel: "noopener noreferrer" }, s.name)]), "."));
}
function go(v) { view = v; draw(); scrollTo(0, 0); main.focus({ preventScroll: true }); }
document.querySelectorAll("nav button").forEach(b => b.addEventListener("click", () => go(b.dataset.view)));

(async () => {
  looks();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  try {
    regions = await (await fetch("data/regions.json")).json();
    if (!regions.some(r => r.id === me.region)) me.region = regions[0].id;
    while (!await getData()) { main.textContent = "Gathering events for the first time. This takes about a minute."; await new Promise(r => setTimeout(r, 3000)); }
    seen(); remind(); draw(); setInterval(poll, 15 * 60 * 1000);
  } catch { main.textContent = "Sorry, the events could not be loaded. Please check Come Along is running, then refresh this page."; }
})();
