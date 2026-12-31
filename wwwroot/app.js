"use strict";
const NEEDS = {
  wheelchair: ["I use a wheelchair or scooter", "Wheelchair", "wheel"], walking: ["I can't walk or stand for long", "Not much walking", "seat"],
  deaf: ["I am Deaf or use sign language", "Deaf", "hands"], hearing: ["I am hard of hearing", "Hard of hearing", "ear"],
  sight: ["I am blind or have sight loss", "Sight loss", "eye"], dementia: ["Dementia or memory problems", "Dementia", "mind"], calm: ["I need somewhere calm and quiet", "Calm and quiet", "leaf"]
};
const WORDS = { yes: "Yes", likely: "Probably", ask: "Ask first", no: "Not suited" };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], WEEK = [1, 2, 3, 4, 5, 6, 0];
// Worked out from the title and the organiser's category. The first match sets the picture on the card.
const LIKES = {
  support: ["Support and advice", /memory|dementia|support|peer |advice|carers|stroke|low vision|mindful|hearing group|deafblind|pigmentosa|seeing changes/i],
  games: ["Games and quizzes", /bingo|quiz|\bgames?\b|chess|snooker|showdown/i],
  music: ["Music and singing", /music|\bsing|choir|concert|\bgigs?\b|tribute|sounds on/i],
  move: ["Exercise and dance", /exercise|tai chi|\bdanc(e|ing)\b|physio|yoga|tennis|curling|boulder|skating|shooting|pilates|sports|sporting|swim|running/i],
  craft: ["Arts and crafts", /craft|knit|\bart\b|creat|paint|drawing|sewing|vision board/i],
  stage: ["Film and theatre", /captioned|film|cinema|theatre|relaxed|comedy/i],
  food: ["Meals together", /lunch|souper|supper|breakfast|\bmeal|food/i],
  walks: ["Walks and nature", /\bwalk|nature|garden|ramble/i],
  learn: ["Books and learning", /\bbooks?\b|writing|library|workshop|\btalk\b|\btours?\b|history/i],
  coffee: ["Coffee and company", /coffee|cuppa|\btea\b|natter|welcom|social|drop.?in|caf[eé]|friendship|living room|community group|community hub/i]
};
const GENDERS = [["woman", "Woman"], ["man", "Man"], ["nonbinary", "Non-binary"], ["other", "Another way"], ["", "Prefer not to say"]];
const AGES = [["u50", "Under 50", 18, 49], ["50", "50 to 64", 50, 64], ["65", "65 to 79", 65, 79], ["80", "80 or over", 80, 120], ["", "Prefer not to say", 0, 200]];
const WITH = [["own", "Usually on my own"], ["friend", "With a friend or family"], ["carer", "With a carer or support worker"], ["", "It varies"]];
const PARTS = [["morning", "Morning", "Before 12"], ["afternoon", "Afternoon", "12 to 5"], ["evening", "Evening", "After 5"]];
const SIZES = [["normal", "Normal"], ["large", "Large"], ["huge", "Very large"]], LOOKS = [["light", "Light"], ["dark", "Dark"], ["contrast", "Yellow on black"]];
const DEFAULT = { v: 1, set: false, region: "sheffield", name: "", age: "", gender: "", company: "", likes: [], needs: [], days: [], parts: [], districts: [], freeOnly: false, sureOnly: false, wide: false, alerts: false, pics: true, autoLock: false, health: null, done: [], size: "normal", look: "light" };

const ICONS = {
  support: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z", games: "M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01",
  music: "M9 18V6l10-2v12M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z", move: "M14 5.500a1.500 1.500 0 1 1-3 0 1.500 1.500 0 0 1 3 0zM5 11l5-2 4 1 2 3h4M12 10l-2 5 4 2v4M9.500 16L6 20",
  craft: "M4 20l1-5L16 4l4 4L9 19zM13 7l4 4", stage: "M4 6h16v12H4zM8 6v12M16 6v12M4 12h4M16 12h4", food: "M7 4v16M4 4v5a3 3 0 0 0 6 0V4M17 20V4c-3 1-4 4-4 8h4",
  walks: "M12 21v-7M12 14c-5 0-7-3-6-6 1-4 4-5 6-5s5 1 6 5c1 3-1 6-6 6zM12 14l3-4", learn: "M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14", coffee: "M5 9h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 10h1a2.500 2.500 0 0 1 0 5h-1M9 3v2M13 3v2",
  other: "M12 4l2.300 5 5.700.600-4.200 3.800 1.200 5.600-5-2.900L7 19l1.200-5.600L4 9.600 9.700 9z",
  wheel: "M10 5.500a1.500 1.500 0 1 1-.01 0M10 9v5h5l2 5M10 11h4M7.500 12a4.500 4.500 0 1 0 6 6", seat: "M7 4v9h9v7M7 13v7M7 9h7", hands: "M8 13V6a1.500 1.500 0 0 1 3 0v5M11 6V4.500a1.500 1.500 0 0 1 3 0V11M14 6.500a1.500 1.500 0 0 1 3 0V14c0 4-2 7-5.500 7S7 19 5 14.500c-.6-1.500 1.500-2.500 3 0",
  ear: "M7 10a5 5 0 0 1 10 0c0 4-4 4-4 7a3 3 0 0 1-5 2M10 10a2 2 0 0 1 4 0", eye: "M3 12s3-6 9-6 9 6 9 6-3 6-9 6-9-6-9-6zM14.500 12a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z", mind: "M9 20v-3H7v-3l-2-1 2-3c0-4 3-6 6-6s6 2.500 6 6c0 3-2 4-2 6v4M11 9a2 2 0 1 1 2 2v1.500", leaf: "M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l8-8",
  ask: "M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 17.500h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",  calendar: "M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M8 3v4M16 3v4", you: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21c0-5 3-8 8-8s8 3 8 8", out: "M14 4h6v6M20 4l-9 9M18 14v6H4V6h6", phone: "M6 4h4l1.5 5-2.500 1.500a11 11 0 0 0 4.500 4.500L15 12.500l5 1.500v4a2 2 0 0 1-2 2C10.500 20 4 13.500 4 6a2 2 0 0 1 2-2z", camera: "M4 8h3l2-3h6l2 3h3v11H4zM15.500 13a3.500 3.500 0 1 1-7 0 3.500 3.500 0 0 1 7 0z", down: "M12 4v11M7 11l5 5 5-5M5 20h14", leave: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9", pin: "M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM14.500 10a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z", clock: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM12 8v4l3 2", coin: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM14.500 9.500c-1-2-4-1.500-4 .5v6H9.500h5M9 12.500h4", tick: "M5 13l4 4L19 7", plus: "M12 5v14M5 12h14", close: "M6 6l12 12M18 6L6 18", next: "M9 5l7 7-7 7", back: "M15 5l-7 7 7 7", filter: "M4 7h16M7 12h10M10 17h4", lock: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3"
};

// Set while logged out: the name and reading choices to show on the log in page.
let locked = null, after = { v: "home" };
// Everything personal stays in this browser. Nothing here is ever sent to the server.
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { if (locked) return; try { localStorage.setItem(k, JSON.stringify(v)); } catch { say("Your browser would not save that."); } };
const old = load("me", {});
let me = { ...DEFAULT, ...old, v: old.v || (old.set ? 0 : 1) }, going = load("going", {}), photo = load("photo", ""), data = null, regions = [];
let view = "home", step = 0, fresh = [], picked = null, homeDay = null, month = null, shown = 20, current = null, board = null, boardSize = 0;
let find = { q: "", when: "", day: "", price: "", need: "", like: "", mine: true }, asMap = false, mapAt = null, map = null, moreFilters = false;
const main = document.getElementById("main"), sheet = document.getElementById("sheet");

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
function icon(name) {
  const ns = "http://www.w3.org/2000/svg", s = document.createElementNS(ns, "svg"), p = document.createElementNS(ns, "path");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.classList.add("i"); p.setAttribute("d", ICONS[name]); s.append(p); return s;
}
const statusBox = document.getElementById("status"); let sayT;
function say(t) { const s = statusBox; if (sheet.open) sheet.append(s); else document.body.append(s); s.textContent = t; clearTimeout(sayT); sayT = setTimeout(() => s.textContent = "", 5000); }
const count = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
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

// ---------- What suits you ----------
/// Reads what the listing itself says about who it is for. Nothing is assumed when it says nothing.
function sort(e) {
  const words = `${e.title} ${e.kind.replace(/-/g, " ")}`, all = Object.keys(LIKES).filter(k => LIKES[k][1].test(words));
  e.likes = all.length ? all : ["other"];
  const only = w => new RegExp(`\\bfor ${w}\\b|(?<!working )\\b${w}(['’]s|s['’])\\b|\\b${w}[- ]only\\b|^${w} aged`, "i").test(e.title);
  e.for = only("(women|ladies)") ? "woman" : only("men") ? "man" : null;
  const t = `${e.title} ${e.summary}`; let m;
  e.ages = (m = t.match(/\b([2-4])0s\s*(?:and|&|to|-|–)\s*([2-6])0s\b/)) ? [+m[1] * 10, +m[2] * 10 + 9]
    : (m = t.match(/\bage[sd]? (\d\d) (?:to|-) (\d\d)\b/i)) ? [+m[1], +m[2]]
    : (m = t.match(/\b(?:aged|ages|over) ?(\d\d)\b|\b(\d\d)\+/i)) ? [+(m[1] || m[2]), 200] : null;
  return e;
}
function fits(e, needs) {
  return needs.every(n => { const s = e.access[n]?.status ?? "ask"; return s !== "no" && !(me.sureOnly && s === "ask"); });
}
function forMe(e) {
  if (e.for && (me.gender === "woman" || me.gender === "man") && e.for !== me.gender) return false;
  const a = AGES.find(x => x[0] === me.age); return !e.ages || !a || (a[3] >= e.ages[0] && a[2] <= e.ages[1]);
}
// Hide what has already finished today, allowing two hours when no end time is given.
function over(e) {
  if (!e.date || e.date > data.today) return false;
  if (e.date < data.today) return true;
  if (!e.start) return false;
  const now = new Date().toLocaleTimeString("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit" });
  const end = e.end > e.start ? e.end : e.start >= "22:00" ? "23:59" : String(+e.start.slice(0, 2) + 2).padStart(2, "0") + e.start.slice(2);
  return end < now;
}
function matches(e, needs = me.needs) {
  if (over(e)) return false;
  if (!me.wide && !e.core) return false;
  if (!fits(e, needs) || !forMe(e)) return false;
  if (me.freeOnly && e.price !== "free") return false;
  if (e.date && me.days.length && !me.days.includes(D(e.date).getUTCDay())) return false;
  const p = part(e); if (me.parts.length && p && !me.parts.includes(p)) return false;
  if (me.districts.length && !e.online && e.district && !me.districts.includes(e.district)) return false;
  return true;
}
// Interests change the order, and never hide anything. All-day drop-ins come after events with a set time.
const liked = e => e.likes.some(l => me.likes.includes(l));
const score = e => (e.kind === "drop-in" ? -1 : 0) + (liked(e) ? 3 : 0) + (me.company === "own" && e.likes.some(l => ["coffee", "food", "support"].includes(l)) ? 1 : 0)
  + me.needs.reduce((t, n) => t + ({ yes: 2, likely: 1 }[e.access[n]?.status] || 0), 0);
/// Why an event was chosen, using only the visitor's own answers and what the listing says.
function reasons(e) {
  const day = e.date && D(e.date).getUTCDay(), p = part(e), mine = me.likes.filter(l => e.likes.includes(l)), ok = me.needs.filter(n => status(e, n) === "yes");
  return [mine.length && ["support", "You enjoy " + mine.map(l => LIKES[l][0].toLowerCase()).join(" and ")],
    ok.length && ["tick", "The organiser says it suits: " + ok.map(n => NEEDS[n][1].toLowerCase()).join(", ")],
    e.date && me.days.includes(day) && ["calendar", `${DAYS[day]}s suit you`], p && me.parts.includes(p) && ["clock", `You like ${p}s`],
    me.districts.includes(e.district) && ["pin", `${area(e.district) || e.district} is on your list`], e.for && e.for === me.gender && ["you", e.for === "woman" ? "It is for women" : "It is for men"],
    e.ages && me.age && ["you", "It is for your age group"], me.company === "own" && e.likes.some(l => ["coffee", "food"].includes(l)) && ["coffee", "A sociable one if you are going on your own"]].filter(Boolean);
}
const why = (e, most = 9) => { const r = reasons(e).slice(0, most); return r.length ? h("ul", { className: "why" }, r.map(([i, t]) => h("li", null, icon(i), h("span", null, t)))) : null; };
const byTime = (a, b) => (a.date + (a.start || "99")).localeCompare(b.date + (b.start || "99"));

// ---------- Event card and details ----------
const status = (e, n) => e.access[n]?.status || "ask";
const cost = e => e.price === "free" ? (e.priceText || "Free") : e.priceText || "Price not listed";
const tile = (k, e) => h("span", { className: "tile k-" + k }, icon(k), e && picture(e));
/// The event's own picture over the coloured background, in the same space. If it will not load, the colour and symbol show instead.
const picture = e => me.pics && /^https:/i.test(e.image || "") ? h("img", { className: "pic", loading: "lazy", decoding: "async", referrerpolicy: "no-referrer", alt: "", src: e.image, onerror: x => (x.target.closest("figure") || x.target).remove() }) : null;
const place = e => [e.venue, e.address && !e.address.toLowerCase().startsWith((e.venue || "?").toLowerCase()) ? e.address : e.venue ? e.address.slice(e.venue.length).replace(/^[\s,]+/, "") : e.address].filter(Boolean).join(", ");
// One line for access on a card. The least certain answer decides it, so it never promises too much.
function access(e) {
  const of = s => me.needs.filter(n => status(e, n) === s).map(n => NEEDS[n][1].toLowerCase()).join(", ");
  for (const [s, ic, say] of [["no", "close", "Not suited: "], ["ask", "ask", "Ask about: "], ["likely", "tick", "Probably suits: "], ["yes", "tick", "Suits: "]]) if (of(s)) return h("p", { className: "suits " + s }, icon(ic), h("span", null, say + of(s)));
  return null;
}
/// A weekly group is one thing to do, so show it once with its next date.
const same = e => (e.title + "|" + (e.venue || e.address)).toLowerCase();
function once(list) {
  const by = new Map(); for (const e of list) by.has(same(e)) ? by.get(same(e)).push(e) : by.set(same(e), [e]);
  return [...by.values()].map(l => ({ e: l[0], more: l.length - 1 }));
}
const eventById = id => data.events.find(e => e.id === id) || data.groups.find(e => e.id === id) || going[id];
/// The title is a real link, so an event can be opened in a new tab, bookmarked or sent to a friend.
const titleLink = e => h("a", { className: "open", href: "#event/" + e.id, "data-key": "open" + e.id, onclick: x => { if (x.ctrlKey || x.metaKey || x.shiftKey) return; x.preventDefault(); openEvent(e); } }, e.title);
function goBtn(e, small) {
  const on = !!going[e.id];
  return h("button", { className: "go" + (small ? "" : " main big") + (on ? " on" : ""), "data-key": "go" + e.id, "aria-pressed": String(on), "aria-label": small ? `I'd like to go to ${e.title}` : null, onclick: () => toggle(e) }, icon(on ? "tick" : "plus"), on ? "You are going" : "I'd like to go");
}
const dateBlock = e => h("span", { className: "date", "aria-hidden": "true" }, e.date ? [h("small", null, fmt(e.date, { weekday: "short" })), h("b", null, D(e.date).getUTCDate()), h("small", null, fmt(e.date, { month: "short" }))] : h("small", null, "Ask for dates"));
const basics = e => [e.online ? "Online" : e.venue || e.address || "Ask where", e.price === "free" ? "Free" : e.price === "paid" ? e.priceText || "Paid" : null, e.for && (e.for === "woman" ? "For women" : "For men")].filter(Boolean).join(" · ");
// Name first, then when, then where. Everything else is on the event's own page.
function card(e, opts = {}) {
  const on = going[e.id], when = e.date ? (opts.day ? dayShort(e.date) + ", " : "") + times(e) : e.pattern || "Ask for dates";
  return h("article", { className: "card" + (on ? " going" : "") }, tile(e.likes[0], e),
    h("div", { className: "body" }, h("h3", null, titleLink(e)),
      h("p", { className: "when" }, when, opts.more ? h("span", null, `Also on ${count(opts.more, "more date")}`) : null),
      h("p", { className: "meta" }, basics(e)),
      access(e), on ? h("p", { className: "suits mine" }, icon("tick"), "You are going") : null),
    h("span", { className: "more" }, icon("next")));
}
/// A notice pinned to the board on Home.
function notice(e) {
  const because = reasons(e).find(r => r[0] !== "tick");
  return h("article", { className: "notice k-" + e.likes[0] + (going[e.id] ? " going" : "") },
    h("div", { className: "art" }, icon(e.likes[0]), picture(e), dateBlock(e), fresh.some(f => f.id === e.id) ? h("span", { className: "new" }, "New") : null),
    h("div", { className: "body" }, h("h3", null, titleLink(e)), h("p", { className: "when" }, e.date ? h("span", { className: "hide" }, longDay(e.date) + ", ") : null, e.date ? times(e) : e.pattern || "Ask for dates"), h("p", { className: "meta" }, basics(e)),
      because ? h("p", { className: "because" }, icon(because[0]), h("span", null, because[1])) : null, access(e)),
    e.date ? goBtn(e, true) : null);
}
const dayShort = s => s === data.today ? "Today" : s === add(data.today, 1) ? "Tomorrow" : fmt(s, { weekday: "short", day: "numeric", month: "short" });

// ---------- An event's own page ----------
const host = u => new URL(u).hostname.replace(/^www\./, "");
const outLink = (u, label, cls = "") => h("a", { className: "btn " + cls, href: u, target: "_blank", rel: "noopener noreferrer" }, h("span", null, label, h("small", null, host(u))), icon("out"));
const goBack = () => history.state?.inside ? history.back() : go("home");
function eventPage() {
  const e = eventById(current), back = h("button", { className: "plain backlink", onclick: goBack }, icon("back"), "Back");
  if (!e) return [h("div", { className: "wrap page" }, back, h("h1", null, "This event is no longer listed"), h("p", { className: "lead" }, "It may have finished, or the organiser may have changed it."), h("div", { className: "row" }, h("button", { className: "main", onclick: () => go("find") }, "Find something else")))];
  const url = safe(e.url), listing = safe(e.listing), tickets = safe(e.tickets), where = place(e), name = e.venue && where.startsWith(e.venue) ? e.venue : "", rest = name ? where.slice(name.length).replace(/^[\s,]+/, "") : "";
  const fact = (i, label, big, ...small) => h("li", null, icon(i), h("div", null, h("small", null, label), h("b", null, big), small.filter(Boolean).map(s => h("p", null, s))));
  const others = Object.keys(NEEDS).filter(n => !me.needs.includes(n)), told = others.filter(n => status(e, n) !== "ask"), silent = others.filter(n => status(e, n) === "ask");
  const rows = list => h("ul", { className: "access" }, list.map(n => h("li", null, icon(NEEDS[n][2]), h("div", null, h("b", null, NEEDS[n][1]), h("p", null, e.access[n]?.why || "The listing does not say.")), h("span", { className: "tag " + status(e, n) }, WORDS[status(e, n)]))));
  const dates = e.date ? data.events.filter(x => x.id !== e.id && same(x) === same(e) && !over(x)).slice(0, 8) : [];
  const alike = once(data.events.filter(x => matches(x) && same(x) !== same(e) && x.likes[0] === e.likes[0])).slice(0, 3);
  const tip = me.company === "own" ? "Going on your own? Ring first and ask if someone can look out for you when you arrive." : me.company === "carer" ? "Ask the organiser if your carer or support worker can come free." : null;
  return [h("article", { className: "wrap page event" }, back,
    h("div", { className: "banner k-" + e.likes[0] }, icon(e.likes[0]), dateBlock(e), h("div", null, h("h1", null, e.title), h("p", null, [LIKES[e.likes[0]]?.[0], e.for && (e.for === "woman" ? "For women" : "For men"), over(e) && "This has finished"].filter(Boolean).join(" · ")))),
    h("div", { className: "cols" },
      h("div", { className: "panelbox keyfacts" },
        h("ul", { className: "facts" }, fact("clock", "When", e.date ? longDay(e.date) : e.pattern || "Dates not published", e.date && times(e), e.date && e.pattern && "Usually: " + e.pattern),
          fact("pin", "Where", e.online ? "Online" : name || where || "See the organiser's page", rest, area(e.district)), fact("coin", "Cost", cost(e)), e.phone && fact("phone", "Phone", h("a", { href: "tel:" + e.phone.replace(/\s/g, "") }, e.phone))),
        e.checkNote && h("p", { className: "note" }, e.checkNote),
        e.date && !over(e) ? goBtn(e) : null, url && outLink(url, "Go to the source page"), tickets && tickets !== url ? outLink(tickets, "Tickets and booking") : null),
      h("div", { className: "story" },
        h("section", { className: "panelbox" }, picture(e) ? h("figure", null, picture(e), h("figcaption", { className: "meta" }, "Picture from ", listing ? h("a", { href: listing, target: "_blank", rel: "noopener noreferrer" }, e.sourceId === "sheff-events" ? e.sourceName : host(listing)) : e.sourceName)) : null, h("h2", null, "About"), h("p", null, e.summary || "The organiser has not written a description. Their page may say more."), /…$/.test(e.summary) && h("p", { className: "meta" }, "This is a short version. The source page has the rest."), tip && h("p", { className: "tip" }, tip)),
        reasons(e).length ? h("section", { className: "panelbox" }, h("h2", null, me.name ? `Why this suits you, ${me.name}` : "Why this suits you"), why(e)) : null,
        h("section", { className: "panelbox" }, h("h2", null, "Access"), me.needs.length ? [h("h3", null, "For you"), rows(me.needs)] : null, told.length ? [me.needs.length ? h("h3", null, "Also") : null, rows(told)] : null,
          silent.length ? h("p", null, h("b", null, "Not mentioned, so please ask: "), silent.map(n => NEEDS[n][1].toLowerCase()).join(", ") + ".") : null,
          h("p", { className: "meta" }, "“Yes” comes from the organiser. “Probably” is our guess. Please check before you travel.")),
        dates.length ? h("section", { className: "panelbox" }, h("h2", null, "Other dates"), h("div", { className: "dates" }, dates.map(x => h("a", { className: "btn", href: "#event/" + x.id, onclick: v => { v.preventDefault(); openEvent(x); } }, `${dayShort(x.date)}${x.start ? ", " + clock(x.start) : ""}`)))) : null,
        !e.online && (e.lat != null || where) ? h("section", { className: "panelbox" }, h("h2", null, "Getting there"), where && h("p", null, where), e.lat != null ? [h("div", { id: "map", className: "map still", inert: true, "aria-hidden": "true" }), h("p", { className: "meta" }, e.pinByName ? "Pin placed using the venue name. Please check the address. " : "", "Map © ", h("a", { href: "https://www.openstreetmap.org/copyright", target: "_blank", rel: "noopener noreferrer" }, "OpenStreetMap"))] : null,
          outLink("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(where || `${e.lat},${e.lng}`), "Get directions")) : null,
        h("section", { className: "panelbox" }, h("h2", null, "Share or save"), h("div", { className: "row" }, h("button", { onclick: () => invite(e) }, "Invite a friend"), "speechSynthesis" in window && h("button", { onclick: () => read(e) }, "Read aloud"), e.date && h("button", { onclick: () => ics(e) }, "Add to phone calendar"))),
        h("section", { className: "panelbox" }, h("h2", null, "Where this came from"), h("p", null, `Listed by ${e.sourceName}. We last checked on ${new Date(data.updated).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}.`), h("div", { className: "links" }, url && outLink(url, "Source page"), listing && listing !== url ? outLink(listing, e.sourceName + " listing") : null)))),
    alike.length ? [h("h2", null, "You might also like"), h("div", { className: "board" }, alike.map(x => notice(x.e)))] : null)];
}

// ---------- Sheet: asks a question over the page. The phone's Back button closes it. ----------
let sheetFrom = null;
function showSheet(make) {
  sheetFrom = document.activeElement?.dataset.key; document.body.append(statusBox); sheet.replaceChildren(...make().flat(9).filter(Boolean));
  if (!sheet.open) { history.pushState({ v: view, step, sheet: true }, ""); sheet.showModal(); }
  sheet.scrollTop = 0;
}
function hideSheet() {
  if (!sheet.open) return; if ("speechSynthesis" in window) speechSynthesis.cancel();
  document.body.append(statusBox); sheet.close(); if (!refocus(sheetFrom)) main.focus({ preventScroll: true });
}
const refocus = k => { const n = k && [...document.querySelectorAll("[data-key]")].find(n => n.dataset.key === k); n?.focus({ preventScroll: true }); return !!n; };
sheet.addEventListener("cancel", e => { e.preventDefault(); history.back(); });
sheet.addEventListener("click", e => { if (e.target === sheet) history.back(); });

function toggle(e) {
  if (going[e.id]) { delete going[e.id]; say("Removed from your calendar."); } else { going[e.id] = e; say(e.checkNote ? "Added to your calendar. Please check it is on." : "Added to your calendar."); }
  save("going", going); const y = scrollY, key = document.activeElement?.dataset.key; draw(); scrollTo({ top: y, behavior: "instant" }); refocus(key);
}
const plain = e => `${e.title}. ${e.date ? longDay(e.date) + ". " + times(e) : e.pattern || ""}. ${e.online ? "Online" : [e.venue, e.address].filter(Boolean).join(", ")}. ${e.priceText || (e.price === "free" ? "Free" : "Price not listed")}.`;
async function invite(e) {
  const link = location.protocol === "https:" ? location.origin + location.pathname + "#event/" + e.id : safe(e.url) || "", text = `Would you like to come along with me? ${plain(e)} ${link}`;
  try { if (navigator.share) await navigator.share({ title: e.title, text }); else { await navigator.clipboard.writeText(text); say("Invitation copied. Paste it into a message or email."); } }
  catch (x) { if (x.name !== "AbortError") say("Sorry, that could not be shared."); }
}
function speak(text) {
  if (speechSynthesis.speaking) return speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = "en-GB"; u.rate = .9; speechSynthesis.speak(u);
}
const read = e => speak(`${plain(e)} ${e.summary} ${me.needs.map(n => `${NEEDS[n][1]}: ${WORDS[status(e, n)]}. ${e.access[n]?.why || ""}`).join(" ")} ${e.checkNote || ""}`);
function ics(e) {
  const esc = s => String(s || "").replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n"), d = e.date.replace(/-/g, "");
  const at = t => `;TZID=Europe/London:${d}T${t.replace(":", "")}00`;
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Come Along//EN", "BEGIN:VEVENT", `UID:${e.id}@comealong`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`,
    e.start ? "DTSTART" + at(e.start) : `DTSTART;VALUE=DATE:${d}`, e.start && e.end && e.end > e.start ? "DTEND" + at(e.end) : null, `SUMMARY:${esc(e.title)}`, `LOCATION:${esc([e.venue, e.address].filter(Boolean).join(", "))}`,
    `DESCRIPTION:${esc([e.summary, e.checkNote, e.phone && "Phone " + e.phone, e.url].filter(Boolean).join("\n"))}`, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Tomorrow", "TRIGGER:-P1D", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].filter(Boolean);
  const a = h("a", { href: URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" })), download: "come-along.ics" });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- Profile questions, used for first set-up and for later changes ----------
const upd = (k, v) => { me[k] = v; board = null; save("me", me); looks(); if (data) seen(true); tally(); };
const tick = (k, v, label, hint, ic) => h("label", { className: "opt" }, h("input", { type: "checkbox", checked: me[k].includes(v), onchange: e => upd(k, e.target.checked ? [...me[k], v] : me[k].filter(x => x !== v)) }), ic, h("span", null, label, hint && h("small", null, hint)));
const needTick = (v, label, ic) => h("label", { className: "opt" }, h("input", { type: "checkbox", checked: me.needs.includes(v), onchange: e => { if (!agreed()) { e.target.checked = false; askHealth(); return; } upd("needs", e.target.checked ? [...me.needs, v] : me.needs.filter(x => x !== v)); } }), ic, h("span", null, label));
const radio = (k, v, label) => h("label", { className: "opt" }, h("input", { type: "radio", name: k, checked: me[k] === v, onchange: () => upd(k, v) }), h("span", null, label));
const flag = (k, label, hint) => h("label", { className: "opt switchy" }, h("span", null, label, hint && h("small", null, hint)), h("input", { type: "checkbox", role: "switch", checked: me[k], onchange: e => upd(k, e.target.checked) }));
const alertSwitch = () => h("label", { className: "opt switchy" }, h("span", null, "Tell me about new events", h("small", null, "Also reminds you the day before. Works while Come Along is open.")), h("input", { type: "checkbox", role: "switch", checked: me.alerts, onchange: async e => {
  const box = e.target; if (box.checked && (!("Notification" in window) || await Notification.requestPermission() !== "granted")) { box.checked = false; say("Your browser has not allowed alerts. New events will still show on your noticeboard."); return; }
  upd("alerts", box.checked); if (box.checked) { say("Alerts are on while Come Along is open."); remind(); } } }));
const group = (title, hint, cls, ...o) => h("fieldset", null, h("legend", null, title), hint && h("p", null, hint), h("div", { className: "opts " + cls }, o));
const names = (list, all) => list.map(x => all.find(a => a[0] === x)?.[1]).filter(Boolean).join(", ");
const area = d => regions.find(r => r.id === me.region)?.districts?.[d];
const STEPS = [
  { key: "about", title: "About you", hint: "Answer as much or as little as you like.", ask: () => [
      h("div", { className: "field" }, h("label", { for: "name" }, "What should we call you?"), h("input", { id: "name", type: "text", maxlength: "30", autocomplete: "given-name", value: me.name, oninput: e => upd("name", e.target.value.trim()) })),
      group("Your age", "Some groups are for certain ages. We leave out the ones that aren't for you.", "pills", AGES.map(a => radio("age", a[0], a[1]))),
      group("Your gender", "Used for women-only and men-only sessions. Everything else is shown to everyone.", "pills", GENDERS.map(g => radio("gender", ...g)))],
    now: () => [me.name, names([me.age], AGES.filter(a => a[0])), names([me.gender], GENDERS.filter(g => g[0]))].filter(Boolean).join(", ") || "Not filled in" },
  { key: "needs", title: "Your needs", hint: "Choose any that apply. We hide events that would not suit you, and show the access details that matter to you.", ask: () => [
      group("What should we take into account?", null, "", Object.entries(NEEDS).map(([k, v]) => needTick(k, v[0], h("span", { className: "tile k-need" }, icon(v[2])))))],
    now: () => me.needs.map(n => NEEDS[n][1]).join(", ") || "None chosen" },
  { key: "likes", title: "What you enjoy", hint: "We put these first. You will still see everything else.", ask: () => [
      group("Pick a few favourites", null, "tiles", Object.entries(LIKES).reverse().map(([k, v]) => tick("likes", k, v[0], null, tile(k))))],
    now: () => me.likes.map(l => LIKES[l]?.[0]).filter(Boolean).join(", ") || "None chosen" },
  { key: "when", title: "When suits you", hint: "Leave these blank if any time is fine.", ask: () => [
      group("Days", null, "days", WEEK.map(d => tick("days", d, DAYS[d]))),
      group("Time of day", null, "three", PARTS.map(p => tick("parts", ...p)))],
    now: () => `${WEEK.filter(d => me.days.includes(d)).map(d => DAYS[d]).join(", ") || "Any day"}. ${names(PARTS.map(p => p[0]).filter(p => me.parts.includes(p)), PARTS) || "Any time"}` },
  { key: "getting", title: "Getting there", hint: "This helps us suggest places you can reach.", ask: () => {
      const areas = [...new Set(data.events.filter(e => e.core || me.wide).map(e => e.district).filter(d => d && area(d)))].sort((a, b) => a.slice(1) - b.slice(1));
      return [regions.length > 1 ? pick("region", "Where do you live?", me.region, regions.map(r => [r.id, r.name]), async v => { upd("region", v); await getData(); draw(); }) : null,
        group("Who goes with you?", null, "pills", WITH.map(w => radio("company", ...w))),
        group("Which areas can you get to?", "Leave blank for anywhere. Events with no postcode are still shown.", "", areas.map(a => tick("districts", a, area(a), a)))]; },
    now: () => [names([me.company], WITH.filter(w => w[0])), me.districts.map(d => area(d) || d).join(", ") || "Anywhere"].filter(Boolean).join(". ") },
  { key: "show", title: "What to show", hint: "You can change any of this later.", ask: () => [
      group("Events", null, "", flag("freeOnly", "Only free events", "Many groups do not list a price, so this hides a lot."), flag("sureOnly", "Only events with access information", "Hides anything marked “Ask first” for your needs."), flag("wide", "All other events too", "Gigs, walks and nights out across the city, not only those aimed at older and disabled people.")),
      group("Alerts", null, "", alertSwitch())],
    now: () => [me.freeOnly ? "Free events only" : "Free and paid", me.sureOnly && "access information needed", me.wide && "all city events", me.alerts ? "alerts on" : "alerts off"].filter(Boolean).join(", ") },
  { key: "looks", title: "Reading", hint: "Make Come Along comfortable to read.", later: true, ask: () => [group("Size of writing", null, "three", SIZES.map(s => radio("size", ...s))), group("Colours", null, "three", LOOKS.map(s => radio("look", ...s)))],
    now: () => `${names([me.size], SIZES)} writing, ${names([me.look], LOOKS).toLowerCase()}` }
];
const FILLED = { about: () => me.name || me.age || me.gender, needs: () => me.needs.length, likes: () => me.likes.length, when: () => me.days.length || me.parts.length, getting: () => me.districts.length || me.company, show: () => me.set };
const isDone = k => me.done.includes(k) || !!FILLED[k]?.();
const markDone = k => { if (!me.done.includes(k)) me.done = [...me.done, k]; };
const editStep = k => { step = STEPS.findIndex(s => s.key === k); go("edit"); };
// Ready-made pictures for anyone who would rather not use a photo. Kept as the emoji itself; a photo is kept as a data address.
const FACES = [["Flowers and nature", "walks", { "🌻": "Sunflower", "🌹": "Rose", "🌷": "Tulip", "🌳": "Tree", "🍀": "Four leaf clover", "🌈": "Rainbow", "☀️": "Sun", "🌙": "Moon" }],
  ["Animals", "coffee", { "🐶": "Dog", "🐱": "Cat", "🐦": "Bird", "🦉": "Owl", "🦊": "Fox", "🐰": "Rabbit", "🦋": "Butterfly", "🐢": "Tortoise" }],
  ["Things I love", "music", { "☕": "Cup of tea or coffee", "🍰": "Cake", "🎵": "Music", "📚": "Books", "🎨": "Painting", "🧶": "Knitting", "⚽": "Football", "🚂": "Steam train" }],
  ["Smiles", "food", { "😊": "Smiling face", "😄": "Laughing face", "😎": "Face with sunglasses", "🥳": "Party face", "🤗": "Hugging face", "👋": "Waving hand", "❤️": "Heart", "⭐": "Star" }]];
const isPhoto = () => photo.startsWith("data:");
const avatar = () => { const kind = photo && !isPhoto() && FACES.find(f => photo in f[2])?.[1]; return h("span", { className: "avatar" + (kind ? " emoji k-" + kind : ""), "aria-hidden": "true" }, isPhoto() ? h("img", { src: photo, alt: "" }) : photo ? h("span", null, photo) : me.name ? [...me.name][0].toUpperCase() : icon("you")); };
/// The big profile circle. A photo is shrunk here and kept on this device, like everything else in the profile.
const photoBtn = () => h("button", { className: "photo", "data-key": "photo", "aria-label": photo ? "Change your picture" : "Choose a picture", onclick: () => showSheet(photoSheet) }, avatar(), h("span", { className: "cam" }, icon("camera")));
const photoSheet = () => [h("div", { className: "sheetbody ask" }, h("h2", { id: "sheet-title" }, "Choose your picture"), h("p", null, "Only you can see it. It stays on this device."),
  h("div", { className: "row" }, h("button", { className: "main", onclick: () => { picker.click(); history.back(); } }, icon("camera"), isPhoto() ? "Use a different photo" : "Use my own photo"), photo ? h("button", { onclick: () => { setPhoto(""); history.back(); say("Picture removed."); } }, "Remove picture") : null, h("button", { className: "plain", onclick: () => history.back() }, "Cancel")),
  FACES.map(([title, kind, set]) => h("div", { role: "group", "aria-label": title }, h("h3", null, title), h("div", { className: "faces" }, Object.entries(set).map(([f, name]) => h("button", { className: "k-" + kind, "aria-label": name, "aria-pressed": String(photo === f), onclick: () => { setPhoto(f); history.back(); say("Picture changed."); } }, f))))))];
function setPhoto(p) { photo = p; save("photo", p); const y = scrollY; draw(); scrollTo({ top: y, behavior: "instant" }); }
const picker = h("input", { type: "file", accept: "image/*", hidden: true, onchange: async () => {
  const file = picker.files[0]; picker.value = ""; if (!file) return;
  try {
    const pic = await createImageBitmap(file), side = Math.min(pic.width, pic.height), c = h("canvas", { width: 400, height: 400 }), g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, 400, 400); g.drawImage(pic, (pic.width - side) / 2, (pic.height - side) / 2, side, side, 0, 0, 400, 400); pic.close();
    say("Picture added."); setPhoto(c.toDataURL("image/jpeg", .85));
  } catch { say("Sorry, that picture could not be opened. Please try another one."); }
} });
document.body.append(picker);
/// The visitor's own answers as buttons. Each one opens the question it came from.
function aboutMe() {
  const chip = (k, i, t) => h("button", { className: "fact", "data-key": "fact" + k + t, "aria-label": `${t}. Change this`, onclick: () => editStep(k) }, icon(i), t);
  const parts = me.parts.map(p => PARTS.find(x => x[0] === p)[1] + "s"), days = WEEK.filter(d => me.days.includes(d));
  const all = [...me.needs.map(n => chip("needs", NEEDS[n][2], NEEDS[n][1])), ...me.likes.filter(l => LIKES[l]).map(l => chip("likes", l, LIKES[l][0])),
    days.length ? chip("when", "calendar", days.length > 2 ? days.map(d => DAYS[d].slice(0, 3)).join(", ") : days.map(d => DAYS[d] + "s").join(" and ")) : null, parts.length ? chip("when", "clock", parts.map((p, i) => i ? p.toLowerCase() : p).join(" and ")) : null,
    me.districts.length ? chip("getting", "pin", me.districts.length > 2 ? count(me.districts.length, "area") : me.districts.map(d => area(d) || d).join(", ")) : null].filter(Boolean);
  const ask = { needs: "Add your needs", likes: "Add what you enjoy", when: "Add your days", getting: "Add your areas" }, gap = Object.keys(ask).find(k => !isDone(k));
  return h("section", { className: "aboutme", "aria-label": "Your profile" }, all.slice(0, 7), all.length > 7 ? h("button", { className: "fact", onclick: () => go("profile") }, `${all.length - 7} more`) : null,
    gap ? h("button", { className: "fact add", "data-key": "add", onclick: () => editStep(gap) }, icon("plus"), ask[gap]) : null);
}
const SETUP = STEPS.filter(s => !s.later);
const weekCount = () => data.events.filter(e => e.date <= add(data.today, 6) && matches(e)).length;
function tally() { const t = document.getElementById("tally"); if (t) t.textContent = `${count(weekCount(), "event")} for you this week`; }

function start() {
  if (step === 0) return [h("section", { className: "welcome" }, h("img", { className: "scene", src: "hills.svg", alt: "" }), h("div", { className: "panel" },
    h("h1", null, me.set ? "Come Along has a new look" : `Find friendly company in ${data.regionName}`),
    h("p", { className: "lead" }, me.set ? "Your profile and calendar are still here. There are a few new questions to help us choose better." : "Groups, coffee mornings and days out for older and disabled people, with honest access information."),
    group("Is this easy to read?", null, "three", SIZES.map(s => radio("size", ...s))),
    h("div", { className: "row" }, h("button", { className: "main big", onclick: () => toStep(1) }, me.set ? "Update my profile" : "Set up my profile"), h("button", { className: "plain", onclick: finish }, me.set ? "Not now" : "Just look around")),
    h("p", { className: "private" }, icon("lock"), "Your answers stay on this device. We never see them."), h("button", { className: "plain", onclick: () => go("privacy") }, "How we use your information")))];
  const s = SETUP[step - 1], last = step === SETUP.length;
  return [h("section", { className: "wizard" },
    h("div", { className: "progress" }, h("p", null, `Step ${step} of ${SETUP.length}`), h("div", { className: "bars", "aria-hidden": "true" }, SETUP.map((_, i) => h("i", { className: i < step ? "on" : "" })))),
    h("h1", null, s.title), h("p", { className: "lead" }, s.hint), s.ask(),
    h("div", { className: "dock" }, h("div", { className: "in" }, h("button", { className: "round", "aria-label": "Back", onclick: () => history.back() }, icon("back")), h("p", { id: "tally", role: "status" }), h("button", { className: "main big", onclick: () => { markDone(s.key); save("me", me); last ? finish() : toStep(step + 1); } }, last ? "See my events" : "Next"))))];
}
function toStep(n) { step = n; keepPlace(); history.pushState({ v: "start", step, inside: true }, "", "#start"); draw(); toTop(); }
function finish() { me.set = me.set || step > 0; me.v = 1; me.met = true; save("me", me); homeDay = null; go("home"); }
function profile() {
  const todo = SETUP.filter(s => !isDone(s.key)), n = SETUP.length - todo.length;
  return [h("div", { className: "wrap page" }, h("section", { className: "idcard" }, photoBtn(), h("div", null, h("h1", null, me.name || "Your profile"), h("p", null, todo.length ? `${n} of ${SETUP.length} parts filled in` : "All filled in"), h("div", { className: "bars", "aria-hidden": "true" }, SETUP.map((_, i) => h("i", { className: i < n ? "on" : "" }))))),
    h("div", { className: "stats" }, h("button", { onclick: () => go("home") }, h("b", null, weekCount()), h("span", null, "for you this week")), h("button", { onclick: () => go("calendar") }, h("b", null, Object.values(going).filter(e => !over(e)).length), h("span", null, "in your calendar"))),

    [["About me", ["about", "needs", "likes"]], ["My outings", ["when", "getting", "show"]]].map(([title, keys]) => [h("h2", null, title), h("ul", { className: "settings" }, keys.map(k => { const i = STEPS.findIndex(s => s.key === k), s = STEPS[i];
      return h("li", null, h("button", { "data-key": "edit" + k, onclick: () => { step = i; go("edit"); } }, h("span", null, h("b", null, s.title), h("small", null, s.now())), s.later || isDone(k) ? icon("next") : h("span", { className: "tag ask" }, "Add"))); }))]),
    h("p", { className: "private" }, icon("lock"), "Your profile and calendar stay on this device. We never see them."),
    h("div", { className: "row" }, h("button", { onclick: () => go("settings") }, "Settings and privacy")))];
}
// ---------- Consent for health information ----------
// Raise HEALTH_V whenever what happens to these answers changes, for example when they are first kept online. Everyone is then asked again the next time they open the app.
const HEALTH_V = 1;
const agreed = () => !!me.health?.yes && me.health.v === HEALTH_V;
const HEALTH = [["ask", "What is this?", "Things like using a wheelchair, hearing loss, sight loss or dementia. This is health information, so it has extra protection and we need your clear permission."],
  ["tick", "What we use it for", "Only to choose events that suit you, and to show you their access details."],
  ["lock", "Where it is kept", "On this device only. It is not sent to us, to event organisers or to anyone else."],
  ["eye", "Who can see it", "Anyone who can open Come Along on this device. You can set a password in Settings."],
  ["close", "What we will never do", "Sell it, share it or use it for adverts."],
  ["back", "You can change your mind", "Go to Settings and choose “Stop using my health information”. Your answers are deleted straight away."]];
const closeThen = act => { addEventListener("popstate", () => setTimeout(act), { once: true }); history.back(); };
function askHealth() {
  const have = me.needs.length > 0, wizard = view === "start", note = "It is your choice. If you say no, you can still use everything in Come Along.";
  const answer = yes => { me.health = { v: HEALTH_V, yes, at: new Date().toISOString() }; if (!yes) { me.needs = []; markDone("needs"); } save("me", me); board = null; if (data) seen(true);
    closeThen(() => { if (yes) { draw(); say("Thank you. You can change your mind at any time."); } else if (wizard) { step === SETUP.length ? finish() : toStep(step + 1); say("No problem. We have skipped that part."); } else { view === "edit" ? history.back() : draw(); say(have ? "Your health answers have been deleted." : "No problem. Nothing has been saved."); } }); };
  showSheet(() => [h("div", { className: "sheetbody ask consent" }, h("h2", { id: "sheet-title" }, "Can we use your health information?"), h("p", { className: "lead" }, note),
    have ? h("p", { className: "note" }, "You have already told us: " + me.needs.map(n => NEEDS[n][1].toLowerCase()).join(", ") + ". Please choose if we can keep using this.") : null,
    h("ul", { className: "facts" }, HEALTH.map(([i, t, p]) => h("li", null, icon(i), h("div", null, h("b", null, t), h("p", null, p))))),
    h("p", { className: "tip" }, h("b", null, "Helping someone else? "), "Read this with them and check they are happy before you answer."),
    "speechSynthesis" in window ? h("button", { onclick: () => speak(["Can we use your health information?", note, ...HEALTH.map(x => x[1] + ". " + x[2])].join(" ")) }, "Read this to me") : null,
    h("div", { className: "choice" }, h("button", { className: "big", onclick: () => answer(true) }, have ? "Yes, keep using it" : "Yes, I agree"), h("button", { className: "big", onclick: () => answer(false) }, have ? "No, delete it" : "No, skip this")))]);
}
/// Asks as soon as the health questions open, and on any page when there are earlier answers with no permission on record.
function healthCheck() {
  if (locked || sheet.open || me.health?.v === HEALTH_V) return;
  const at = view === "start" ? SETUP[step - 1]?.key : view === "edit" ? STEPS[step]?.key : null;
  if (at === "needs" || (me.needs.length && !["start", "edit", "privacy", "login"].includes(view))) askHealth();
}
function healthRow() {
  const day = me.health && new Date(me.health.at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return [h("div", { className: "panelbox health" }, h("h3", null, "Health information"),
    h("p", null, agreed() ? `You agreed on ${day}. ${me.needs.length ? "You told us: " + me.needs.map(n => NEEDS[n][1].toLowerCase()).join(", ") + "." : "You have not told us anything yet."}` : me.health ? `You said no on ${day}. We do not hold any.` : "We have not asked you yet, and we do not hold any."),
    h("div", { className: "row" }, agreed() ? h("button", { className: "danger", "data-key": "stophealth", onclick: () => confirmSheet("Stop using your health information?", "Your health answers will be deleted straight away. The rest of your profile and your calendar will stay.", "Keep using it", "Stop and delete it", () => {
      me.needs = []; me.health = { v: HEALTH_V, yes: false, at: new Date().toISOString() }; save("me", me); board = null; closeThen(() => { draw(); say("Your health answers have been deleted."); }); }) }, "Stop using my health information") : h("button", { "data-key": "askhealth", onclick: askHealth }, "Read about it and choose")))];
}
function privacy() {
  const part = (title, ...o) => h("section", { className: "panelbox" }, h("h2", null, title), o), list = (...o) => h("ul", null, o.map(t => h("li", null, t)));
  return [h("div", { className: "wrap page privacy" }, h("button", { className: "plain backlink", onclick: goBack }, icon("back"), "Back"), h("h1", null, "Your privacy"), h("p", { className: "lead" }, "No adverts, no tracking and no selling your information."),
    h("div", { className: "stream" },
      part("What you tell us", h("p", null, "Your name, age, gender, interests, days, areas, picture and calendar. All of it is optional. We use it to choose events for you, and it is kept on this device only.")),
      part("Your health information", h("p", null, "We only ask for this with your clear permission, and you can say no."), h("ul", { className: "facts" }, HEALTH.map(([i, t, p]) => h("li", null, icon(i), h("div", null, h("b", null, t), h("p", null, p)))))),
      part("What is kept on this device", list("Your answers, picture and calendar", "Your choice about health information, and the date you made it", "Which events you have already seen, so we can mark new ones", "A copy of the site, so it opens without a signal"),
        h("p", null, "If you set a password, logging out scrambles your details until you log back in. Only your first name still shows. While you are logged in they are not scrambled."), h("p", null, "Without a password, anyone who uses this device and browser can see them. They do not appear on your other devices.")),
      part("What other websites can see", h("p", null, "Your answers are never sent to anyone. Like any website, showing you a page means your device contacts these services, and they can see its internet address:"), list("GitHub, which hosts Come Along", "OpenStreetMap, when a map is on screen", "Sheffield Events, when its event pictures are on screen. You can turn pictures off in Settings"), h("p", null, "Links to organisers, tickets and directions open other websites, which have their own privacy rules.")),
      part("If you share an event", h("p", null, "“Invite a friend” sends only the event and its link. Nothing from your profile is included.")),
      part("You are in control", h("p", null, "In Settings you can:"), list("See and change your answers", "Download a copy of everything", "Stop us using your health information", "Delete your account"), h("div", { className: "row" }, h("button", { onclick: () => go("settings") }, "Open Settings")))))];
}
/// A question with a safe answer first, used before anything is removed.
const confirmSheet = (title, text, keep, yes, act) => showSheet(() => [h("div", { className: "sheetbody ask" }, h("h2", { id: "sheet-title" }, title), h("p", null, text), h("div", { className: "row" }, h("button", { className: "main", onclick: () => history.back() }, keep), h("button", { className: "danger", onclick: act }, yes)))]);
function settings() {
  const link = (k, i, title, note, act) => h("li", null, h("button", { "data-key": k, onclick: act }, icon(i), h("span", null, h("b", null, title), h("small", null, note)), icon("next")));
  const plans = Object.keys(going).length, look = STEPS.find(s => s.key === "looks"), hasPassword = !!load("lock", null);
  return [h("div", { className: "wrap page" }, h("h1", null, "Settings"),
    h("h2", null, "Reading and pictures"), h("ul", { className: "settings" }, link("setlooks", "eye", "Writing size and colours", look.now(), () => editStep("looks"))),
    h("div", { className: "opts" }, flag("pics", "Show event pictures", "Turn this off to use less data."), alertSwitch()),
    h("h2", null, "Privacy"), h("p", { className: "private" }, icon("lock"), "No adverts and no tracking. What you tell us stays on this device."),
    h("ul", { className: "settings" }, link("setprivacy", "lock", "How we use your information", "What is kept, where, and who can see it", () => go("privacy"))), healthRow(),
    h("h2", null, "Log in and security"), h("ul", { className: "settings" },
      link("setpass", "lock", hasPassword ? "Change my password" : "Set a password", hasPassword ? "Your password is on" : "Keeps your details private on a shared device", () => passwordSheet()),
      hasPassword ? link("setnopass", "close", "Remove my password", "Log in without one", () => passwordSheet(true)) : null),
    hasPassword ? h("div", { className: "opts" }, flag("autoLock", "Log me out when I am away", "After 30 minutes without using Come Along.")) : null,
    h("div", { className: "row" }, h("button", { className: "big", "data-key": "logout", onclick: askLogOut }, icon("leave"), "Log out")),
    h("h2", null, "Your data"), h("ul", { className: "settings" },
      link("setprofile", "you", "Change my profile", "See or change any answer", () => go("profile")),
      link("setcopy", "down", "Download my data", "A file with everything kept on this device", copyData),
      link("setplans", "calendar", "Empty my calendar", plans ? count(plans, "saved event") : "Nothing saved", () => plans ? confirmSheet("Empty your calendar?", `This removes ${count(plans, "saved event")} from this device. It cannot be undone.`, "Keep them", "Empty my calendar", () => { going = {}; save("going", going); board = null; history.back(); draw(); say("Your calendar is empty."); }) : say("Your calendar is already empty."))),
    h("h2", null, "Delete my account"), h("p", null, "Your account only exists on this device, so deleting it here removes it completely and straight away."),
    h("div", { className: "row" }, h("button", { className: "danger big", "data-key": "delete", onclick: () => confirmSheet("Delete your account?", "This removes your profile, your picture and the events in your calendar from this device. It cannot be undone.", "Keep my account", "Delete my account", wipe) }, "Delete my account")))];
}
function copyData() {
  const a = h("a", { href: URL.createObjectURL(new Blob([JSON.stringify({ profile: me, picture: photo, calendar: Object.values(going), seenEvents: load("seen", []), reminders: load("reminded", []) }, null, 2)], { type: "application/json" })), download: "my-come-along-data.json" });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say("Your data has been downloaded.");
}
function wipe() {
  if ("caches" in window) caches.keys().then(k => k.forEach(n => caches.delete(n))).catch(() => {});
  try { [...MINE, "lock", "vault", "out", "last"].forEach(k => localStorage.removeItem(k)); } catch { /* nothing was stored */ }
  me = { ...DEFAULT }; going = {}; locked = null; after = { v: "home" }; photo = ""; fresh = []; board = null; looks(); hideSheet(); step = 0; go("start"); say("Your account has been deleted.");
}
function edit() {
  const s = STEPS[step] || STEPS[0];
  return [h("section", { className: "wizard" }, h("h1", null, s.title), h("p", { className: "lead" }, s.hint), s.ask(),
    h("div", { className: "dock" }, h("div", { className: "in" }, h("p", { id: "tally", role: "status" }), h("button", { className: "main big", onclick: () => { me.set = true; markDone(s.key); save("me", me); history.back(); } }, "Done"))))];
}

// ---------- Screens ----------
function sections(list) {
  const end = add(data.today, 6), name = e => e.date === data.today ? "Today" : e.date === add(data.today, 1) ? "Tomorrow" : e.date <= end ? "Later this week" : "Coming up", out = []; let last, box;
  for (const { e, more } of list) { if (name(e) !== last) out.push(h("h2", null, last = name(e)), box = h("div", { className: "cards" })); box.append(card(e, { day: !["Today", "Tomorrow"].includes(last), more })); }
  return out;
}
const cards = (list, o) => h("div", { className: "cards" }, list.map(e => card(e, o)));
/// The notices for this visit: best matches first, with a mix of activities and places. Kept until Home is opened afresh, so nothing jumps when one is saved.
function pickBoard(ahead) {
  const pool = once(ahead.filter(e => !going[e.id])).map(x => x.e), out = [], kinds = {}, spots = {}, titles = new Set(Object.values(going).map(e => e.title)), isNew = new Set(fresh.map(e => e.id));
  const worth = e => score(e) + (e.start ? 1 : 0) - (D(e.date) - D(data.today)) / 864e5 / 10 - (/^Christmas/.test(e.checkNote || "") ? 3 : 0) + (isNew.has(e.id) ? 2 : 0) - 1.5 * (kinds[e.likes[0]] || 0) - (spots[e.venue] || 0) - (titles.has(e.title) ? 6 : 0);
  while (out.length < 24 && pool.length) {
    let top = 0; for (let i = 1; i < pool.length; i++) if (worth(pool[i]) > worth(pool[top])) top = i;
    const [e] = pool.splice(top, 1); out.push(e.id); titles.add(e.title); kinds[e.likes[0]] = (kinds[e.likes[0]] || 0) + 1; spots[e.venue] = (spots[e.venue] || 0) + 1;
  }
  return out;
}
function home() {
  const end = add(data.today, 6), hour = +new Date().toLocaleTimeString("en-GB", { timeZone: "Europe/London", hour: "2-digit", hour12: false }).slice(0, 2);
  const mine = Object.values(going).filter(e => !over(e)).sort(byTime), ahead = data.events.filter(e => matches(e)), all = ahead.filter(e => e.date <= end);
  const personal = me.likes.length || me.needs.length || me.days.length || me.parts.length || me.districts.length;
  const jump = innerWidth < 700 ? 4 : 6; board ??= pickBoard(ahead); boardSize ||= jump;
  const notices = board.map(eventById).filter(e => e && !over(e));
  const days = Array.from({ length: 7 }, (_, i) => add(data.today, i)), on = d => all.filter(e => e.date === d);
  if (!homeDay || homeDay < data.today) homeDay = days.find(d => on(d).length) || data.today;
  const today = on(homeDay).sort((a, b) => score(b) - score(a)), some = today.slice(0, 4).sort(byTime);
  const hello = `Good ${hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"}`;
  return [h("div", { className: "wrap page homepage" },
    h("section", { className: "cover" }, h("img", { className: "scene", src: "hills.svg", alt: "" }), h("div", { className: "who" }, photoBtn(),
      h("div", null, h("h1", null, me.name || hello), h("p", null, personal ? `${me.name ? hello + ". " : ""}${all.length ? `${count(all.length, "event")} for you this week.` : "Nothing fits your profile this week. Try adding more days or areas."}` : "Tell us a little about yourself and this page will fill with things that suit you.")),
      h("button", { className: personal ? "" : "main", onclick: () => go(personal ? "profile" : "start") }, personal ? "Edit my profile" : "Set up my profile"))),
    h("div", { className: "wall" },
      h("div", { className: "aside" },
        personal ? h("section", { className: "panelbox me" }, h("h2", null, "About me"), aboutMe()) : null,
        h("section", { className: "panelbox plans" + (mine.length ? "" : " none") }, h("h2", null, "My plans"),
          mine.length ? [h("ul", null, mine.slice(0, 3).map(e => h("li", { className: "k-" + e.likes[0] }, dateBlock(e), h("div", null, titleLink(e), h("small", null, h("span", { className: "hide" }, longDay(e.date) + ", "), times(e)))))), h("button", { className: "plain", onclick: () => go("calendar") }, mine.length > 3 ? `See all ${mine.length} in my calendar` : "Open my calendar")]
            : h("p", null, "Nothing yet. Choose “I'd like to go” on a notice and it will appear here."))),
      h("div", { className: "stream" },
        h("section", null, h("div", { className: "headline" }, h("div", null, h("h2", null, "Might interest you"), h("p", { className: "meta" }, fresh.length ? `${count(fresh.length, "new event")} since your last visit` : personal ? "Picked from your profile" : "A mix of what is on")), h("button", { className: "plain", onclick: () => { find = { q: "", when: "", day: "", price: "", need: "", like: "", mine: true }; shown = 20; asMap = false; go("find"); } }, "See all")),
          notices.length ? h("div", { className: "board" }, notices.slice(0, boardSize).map(notice)) : h("p", { className: "box" }, "No notices match your profile yet."),
          notices.length > boardSize ? h("div", { className: "row" }, h("button", { "data-key": "morenotices", onclick: () => { const next = notices[boardSize]; boardSize += jump; const y = scrollY; draw(); scrollTo({ top: y, behavior: "instant" }); refocus("open" + next.id); } }, "Show more notices")) : null),
        h("section", { className: "panelbox" }, h("h2", null, "Upcoming"),
          h("div", { className: "strip", role: "group", "aria-label": "Choose a day" }, days.map(d => { const n = on(d).length; return h("button", { "data-key": "day" + d, "aria-pressed": String(d === homeDay), "aria-label": `${longDay(d)}, ${count(n, "event")}`, onclick: () => { homeDay = d; const y = scrollY; draw(); scrollTo({ top: y, behavior: "instant" }); refocus("day" + d); } }, h("small", null, fmt(d, { weekday: "short" })), h("b", null, D(d).getUTCDate()), h("i", null, n || "–")); })),
          h("h3", { className: "dayname" }, dayName(homeDay)),
          some.length ? cards(some) : h("p", { className: "box" }, "Nothing that suits you is listed for this day."),
          today.length > some.length ? h("div", { className: "row" }, h("button", { onclick: () => { picked = homeDay; month = homeDay.slice(0, 7); go("calendar"); } }, `See all ${today.length} on this day`)) : null))))];
}
function pick(id, label, value, opts, change) {
  return h("div", { className: "field" }, h("label", { for: id }, label), h("select", { id, onchange: e => change(e.target.value) }, opts.map(([v, t]) => h("option", { value: v, selected: v === value }, t))));
}
function findList() {
  const words = find.q.toLowerCase().split(/\s+/).filter(Boolean), needs = find.need ? [find.need] : [];
  const ok = e => (find.mine ? matches(e) : (me.wide || e.core) && !over(e)) && fits(e, needs) && (!find.like || e.likes.includes(find.like)) && (!find.price || e.price === find.price) && words.every(w => `${e.title} ${e.summary} ${e.venue} ${e.address} ${e.kind}`.toLowerCase().includes(w));
  const until = find.when === "today" ? data.today : find.when === "week" ? add(data.today, 6) : "9999";
  return { dated: data.events.filter(e => ok(e) && e.date <= until && (!find.day || String(D(e.date).getUTCDay()) === find.day)), groups: data.groups.filter(ok) };
}
function results() {
  const { dated, groups } = findList(), things = once(dated), n = things.length;
  const flip = v => () => { if (asMap === v) return; asMap = v; refreshFind(); document.querySelector(".switch [aria-pressed=true]").focus(); };
  const bar = h("div", { className: "bar" }, h("p", { role: "status" }, h("b", null, count(n, "thing") + " to do")),
    h("div", { className: "switch", role: "group", "aria-label": "Show events as" }, h("button", { "aria-pressed": String(!asMap), onclick: flip(false) }, "List"), h("button", { "aria-pressed": String(asMap), onclick: flip(true) }, "Map")));
  if (asMap) return [bar, mapView(dated)];
  return [bar, n ? sections(things.slice(0, shown)) : h("p", { className: "box" }, "Nothing matches. Try fewer filters, or tap “Everyone” to look beyond your profile."),
    things.length > shown ? h("div", { className: "row" }, h("button", { className: "main", onclick: () => { shown += 20; refreshFind(); } }, "Show more events")) : null,
    groups.length ? [h("h2", null, "Regular groups to ask about"), h("p", null, "These are real groups, but they do not publish their dates."), cards(groups)] : null];
}
function refreshFind() { document.getElementById("results").replaceChildren(...results().flat(9).filter(Boolean)); startMap(); }
function finder() {
  const set = k => v => { find[k] = v; shown = 20; refreshFind(); };
  const like = (k, label) => h("button", { type: "button", "aria-pressed": String(find.like === k), onclick: e => { set("like")(k); for (const b of e.currentTarget.parentNode.children) b.setAttribute("aria-pressed", String(b === e.currentTarget)); } }, k ? icon(k) : null, label);
  return [h("div", { className: "wrap page" }, h("h1", null, "Find events"),
    h("div", { className: "switch whose", role: "group", "aria-label": "Whose events" }, [[true, "For me"], [false, "Everyone"]].map(([v, t]) => h("button", { "aria-pressed": String(find.mine === v), onclick: e => { set("mine")(v); for (const b of e.currentTarget.parentNode.children) b.setAttribute("aria-pressed", String(b === e.currentTarget)); } }, v ? icon("you") : null, t))),
    h("div", { className: "searchbar" }, h("label", { for: "q", className: "hide" }, "Search events"), h("input", { id: "q", type: "search", placeholder: "Search events", value: find.q, oninput: e => set("q")(e.target.value) }),
      h("button", { "aria-expanded": String(moreFilters), "aria-controls": "filters", onclick: e => { moreFilters = !moreFilters; e.currentTarget.setAttribute("aria-expanded", moreFilters); document.getElementById("filters").hidden = !moreFilters; } }, icon("filter"), "Filters")),
    h("div", { id: "filters", className: "filters", hidden: !moreFilters },
      pick("fwhen", "When", find.when, [["", "Any date"], ["today", "Today"], ["week", "Next 7 days"]], set("when")),
      pick("fday", "Day", find.day, [["", "Any day"], ...WEEK.map(d => [String(d), DAYS[d]])], set("day")),
      pick("fprice", "Cost", find.price, [["", "Free and paid"], ["free", "Free only"], ["paid", "Paid only"]], set("price")),
      pick("fneed", "Suitable for", find.need, [["", "Any"], ...Object.entries(NEEDS).map(([k, v]) => [k, v[1]])], set("need"))),
    h("div", { className: "likes", role: "group", "aria-label": "Type of event" }, like("", "All"), Object.entries(LIKES).reverse().sort((a, b) => me.likes.includes(b[0]) - me.likes.includes(a[0])).map(([k, v]) => like(k, v[0]))),
    h("div", { id: "results" }, results()))];
}
// ---------- Map ----------
let mapEvents = [], picks = [], lastPicks = [];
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
function pickPlace(chosen, stay) {
  picks = chosen;
  const out = chosen.flatMap(p => { const by = new Map(); for (const e of p.events) by.set(e.title, [...(by.get(e.title) || []), e]); return [h("h2", null, p.name), p.events[0].pinByName ? h("p", { className: "meta" }, "Pin placed using the venue name. Please check the address.") : null, [...by.values()].map(l => card(l[0], { day: true, more: l.length - 1 }))]; });
  const side = document.getElementById("side"); side.replaceChildren(...out.flat(9).filter(Boolean)); side.scrollTop = 0;
  if (!stay && side.getBoundingClientRect().top > innerHeight * .75) side.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}
function startMap() {
  const el = document.getElementById("map"); if (!el) { map = null; return; }
  if (view === "event") { makeMap(el, places([eventById(current)]), null, () => {}, () => {}).start(); map = null; return; }
  map = makeMap(el, places(mapEvents), mapAt, pickPlace, at => mapAt = at); map.start();
  // Coming back from an event, or saving one, keeps the same venue open beside the map.
  const again = places(mapEvents).filter(p => lastPicks.some(o => o.lat === p.lat && o.lng === p.lng)); if (again.length) pickPlace(again, true);
}
function calendar() {
  month ??= data.today.slice(0, 7); picked ??= data.today;
  const first = month + "-01", lead = (D(first).getUTCDay() + 6) % 7, days = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).getUTCDate();
  const last = data.events.at(-1)?.date ?? data.today, suits = data.events.filter(e => matches(e)), cells = [];
  for (let i = 0; i < lead; i++) cells.push(h("span", { "aria-hidden": "true" }));
  for (let i = 1; i <= days; i++) {
    const d = `${month}-${String(i).padStart(2, "0")}`, n = suits.filter(e => e.date === d).length, mine = Object.values(going).filter(e => e.date === d).length;
    if (!mine && (d < data.today || d > last)) { cells.push(h("span", null, i)); continue; }
    cells.push(h("button", { className: (mine ? "mine" : "") + (d === data.today ? " today" : ""), "aria-pressed": String(d === picked), "aria-label": `${longDay(d)}. ${count(n, "event")} for you.${mine ? ` You are going to ${mine}.` : ""}`, onclick: () => { picked = d; draw(); document.getElementById("day").focus(); } }, h("b", null, i), h("small", null, n || "")));
  }
  const move = n => () => { const d = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5) - 1 + n, 1, 12)); month = iso(d).slice(0, 7); draw(); refocus(n < 0 ? "prev" : "next"); };
  const mine = Object.values(going).filter(e => e.date === picked).sort(byTime), rest = suits.filter(e => e.date === picked && !going[e.id]);
  return [h("div", { className: "wrap page" }, h("div", { className: "calwrap" }, h("section", { className: "month" },
      h("div", { className: "monthbar" }, h("h1", null, fmt(first, { month: "long", year: "numeric" })), h("button", { className: "round", "data-key": "prev", "aria-label": "Previous month", onclick: move(-1), disabled: month <= data.today.slice(0, 7) }, icon("back")), h("button", { className: "round", "data-key": "next", "aria-label": "Next month", onclick: move(1), disabled: month >= last.slice(0, 7) }, icon("next"))),
      h("div", { className: "cal" }, ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => h("em", { "aria-hidden": "true" }, d)), cells),
      h("p", { className: "meta" }, "The small number shows how many events suit you. Filled days have something you are going to.")),
    h("section", null, h("h2", { id: "day", tabindex: "-1" }, dayName(picked)),
      mine.length ? [h("h3", null, "You are going"), cards(mine)] : null, rest.length ? [mine.length ? h("h3", null, "Also on") : null, cards(rest)] : null,
      !mine.length && !rest.length ? h("p", { className: "box" }, "Nothing that suits you is listed for this day.") : null)))];
}

// ---------- Log in, log out and password ----------
// There is no server, so the password protects what is on this device. Logging out scrambles it (AES-GCM, with a key made from the password by PBKDF2), and nobody can reset it.
const MINE = ["me", "going", "seen", "reminded", "photo"], ROUNDS = 600000, AWAY = 30 * 60 * 1000;
const b64 = b => btoa(Array.from(new Uint8Array(b), c => String.fromCharCode(c)).join("")), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function keyFrom(password, salt, rounds) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
  return b64(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: un64(salt), iterations: rounds }, base, 256));
}
const aes = key => crypto.subtle.importKey("raw", un64(key), "AES-GCM", false, ["encrypt", "decrypt"]);
const unscramble = async (v, key) => JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: un64(v.iv) }, await aes(key), un64(v.data))));
async function setPassword(password) { const salt = b64(crypto.getRandomValues(new Uint8Array(16))); save("lock", { salt, rounds: ROUNDS, key: await keyFrom(password, salt, ROUNDS) }); }
const isPassword = async password => { const l = load("lock", null); return !!l && await keyFrom(password, l.salt, l.rounds) === l.key; };
async function logOut() {
  const lock = load("lock", null), shown = { name: me.name, size: me.size, look: me.look };
  try {
    if (lock) {
      const mine = Object.fromEntries(MINE.map(k => [k, localStorage.getItem(k)])), iv = crypto.getRandomValues(new Uint8Array(12));
      const vault = { ...shown, salt: lock.salt, rounds: lock.rounds, iv: b64(iv), data: b64(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aes(lock.key), new TextEncoder().encode(JSON.stringify(mine)))) };
      localStorage.setItem("vault", JSON.stringify(vault));
      // Only remove the readable copy once the scrambled one is known to open.
      if (JSON.stringify(await unscramble(load("vault", {}), lock.key)) !== JSON.stringify(mine)) throw Error("The copy did not match.");
      [...MINE, "lock"].forEach(k => localStorage.removeItem(k));
    } else localStorage.setItem("out", JSON.stringify(shown));
  } catch (x) { console.error(x); localStorage.removeItem("vault"); say("Sorry, we could not log you out. Nothing has been changed."); return; }
  locked = shown; me = { ...DEFAULT, ...shown }; going = {}; photo = ""; fresh = []; board = null; after = { v: "home" }; looks();
  if (data) { view = "login"; history.pushState({ v: "login" }, "", "#login"); draw(); toTop(); }
}
async function logIn(password) {
  const v = load("vault", null);
  if (v) {
    const key = await keyFrom(password, v.salt, v.rounds); let mine; try { mine = await unscramble(v, key); } catch { return false; }
    for (const k of MINE) if (mine[k] != null) localStorage.setItem(k, mine[k]);
    localStorage.setItem("lock", JSON.stringify({ salt: v.salt, rounds: v.rounds, key })); localStorage.removeItem("vault");
  }
  localStorage.removeItem("out"); locked = null; me = { ...DEFAULT, ...load("me", {}) }; going = load("going", {}); photo = load("photo", ""); Object.values(going).forEach(sort); touch();
  looks(); seen(); remind(); const to = after; if (to.id) current = to.id; go(to.v); say(me.name ? `Welcome back, ${me.name}.` : "You are logged in."); return true;
}
const touch = () => { if (!locked && load("lock", null)) save("last", Date.now()); };
const awayTooLong = () => !locked && me.autoLock && load("lock", null) && Date.now() - load("last", Date.now()) > AWAY;
document.addEventListener("visibilitychange", async () => { if (document.hidden) touch(); else if (data && awayTooLong()) { if (sheet.open) hideSheet(); await logOut(); } });
setInterval(() => { if (!document.hidden) touch(); }, 60000);
// Logging out in one tab logs out the others, so none of them can write readable details back.
addEventListener("storage", e => { if (["vault", "out", "lock"].includes(e.key)) location.reload(); });

const secret = (id, label, auto, hint) => h("div", { className: "field" }, h("label", { for: id }, label), hint && h("p", { className: "meta", id: id + "-hint" }, hint), h("input", { id, type: "password", required: true, autocomplete: auto, autocapitalize: "none", spellcheck: "false", "aria-describedby": hint ? id + "-hint" : null }));
const reveal = () => h("label", { className: "reveal" }, h("input", { type: "checkbox", onchange: e => { for (const i of e.target.form.querySelectorAll(".field input")) i.type = e.target.checked ? "text" : "password"; } }), "Show what I type");
/// A form that says what went wrong next to the button. `act` returns a message, or nothing when all is well.
function secretForm(button, act, ...kids) {
  const wrong = h("p", { className: "wrong", role: "alert" }), go = h("button", { className: "main big" }, button);
  return h("form", { onsubmit: async e => {
    e.preventDefault(); if (go.disabled) return; wrong.textContent = ""; go.disabled = true; go.textContent = "One moment…"; let bad;
    try { bad = await act(id => e.target.querySelector("#" + id)?.value || ""); } catch (x) { console.error(x); bad = "Sorry, that did not work. Please try again."; }
    go.disabled = false; go.textContent = button; if (bad) { wrong.textContent = bad; e.target.querySelector(".field input")?.focus(); }
  } }, kids, wrong, h("div", { className: "row" }, go));
}
function passwordSheet(remove) {
  const has = !!load("lock", null), title = remove ? "Remove your password" : has ? "Change your password" : "Set a password";
  showSheet(() => [h("div", { className: "sheetbody ask" }, h("h2", { id: "sheet-title" }, title),
    h("p", null, remove ? "Anyone using this device will be able to open Come Along as you." : "You will need this to log back in on this device. We never see it, so we cannot reset it. Please keep a note of it somewhere safe."),
    secretForm(remove ? "Remove password" : "Save password", async val => {
      if (has && !await isPassword(val("pw-now"))) return "That is not your current password.";
      if (remove) { localStorage.removeItem("lock"); localStorage.removeItem("last"); me.autoLock = false; save("me", me); }
      else { if (val("pw-new").length < 8) return "Please use at least 8 characters."; if (val("pw-new") !== val("pw-again")) return "The two new passwords do not match."; await setPassword(val("pw-new")); touch(); }
      history.back(); draw(); say(remove ? "Password removed." : "Password saved.");
    }, has ? secret("pw-now", "Current password", "current-password") : null, remove ? null : [secret("pw-new", has ? "New password" : "Password", "new-password", "At least 8 characters. Three short words work well."), secret("pw-again", "Type it again", "new-password")], reveal()),
    h("button", { className: "plain", onclick: () => history.back() }, "Cancel"))]);
}
const askLogOut = () => load("lock", null) ? logOut() : showSheet(() => [h("div", { className: "sheetbody ask" }, h("h2", { id: "sheet-title" }, "Log out without a password?"), h("p", null, "You have not set a password, so anyone using this device could log back in as you."),
  h("div", { className: "row" }, h("button", { className: "main", onclick: () => { history.back(); setTimeout(passwordSheet, 250); } }, "Set a password first"), h("button", { onclick: () => { hideSheet(); logOut(); } }, "Log out anyway"), h("button", { className: "plain", onclick: () => history.back() }, "Cancel")))]);
function login() {
  const hasPassword = !!load("vault", null);
  return [h("section", { className: "welcome" }, h("img", { className: "scene", src: "hills.svg", alt: "" }), h("div", { className: "panel login" }, avatar(),
    h("h1", null, locked?.name ? `Welcome back, ${locked.name}` : "Welcome back"), h("p", { className: "lead" }, hasPassword ? "Enter your password to open your profile and calendar." : "You are logged out."),
    hasPassword ? secretForm("Log in", async val => await logIn(val("pw")) ? "" : "That password is not right. Please try again.", secret("pw", "Password", "current-password"), reveal())
      : h("div", { className: "row" }, h("button", { className: "main big", onclick: () => logIn() }, "Log in")),
    h("button", { className: "plain", onclick: () => confirmSheet(hasPassword ? "Forgotten your password?" : "Start again?", (hasPassword ? "Your password is only on this device and we never see it, so we cannot reset it. You can delete this account and set up a new one. " : "") + "This removes the profile, picture and calendar on this device. It cannot be undone.", "Go back", "Delete and start again", wipe) }, hasPassword ? "Forgotten your password?" : "Not you? Start again"),
    h("p", { className: "private" }, icon("lock"), "Your details stay on this device.")))];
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
  data = await r.json(); data.events.forEach(sort); data.groups.forEach(sort); Object.values(going).forEach(sort);
  data.today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/London" }); return true;
}
async function poll() {
  try {
    if (locked) return void await getData();
    const was = data.updated, day = data.today; await getData(); remind(); if (data.today !== day && view === "home" && !sheet.open) draw(); if (data.updated === was) return;
    seen(); if (fresh.length) notify(fresh.length === 1 ? "A new event suits you" : `${fresh.length} new events suit you`, fresh.slice(0, 3).map(e => e.title).join(", "));
    if (view === "home" && !sheet.open) draw();
  } catch { /* offline: keep showing what we have and try again next time */ }
}

// ---------- Frame ----------
function looks() { document.documentElement.dataset.size = me.size; document.documentElement.dataset.look = me.look; }
const VIEWS = { home, find: finder, calendar, profile, start, edit, event: eventPage, settings, login, privacy };
const TITLES = { find: "Find events", calendar: "Calendar", profile: "My profile", settings: "Settings", login: "Log in", privacy: "Your privacy" };
function draw() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  document.body.dataset.view = view;
  main.replaceChildren(...VIEWS[view]().flat(9).filter(Boolean));
  startMap(); tally();
  setTimeout(healthCheck);
  const title = view === "event" ? eventById(current)?.title : TITLES[view]; document.title = (title ? title + " · " : "") + "Come Along";
  document.querySelectorAll("header [data-view]").forEach(b => b.dataset.view === (view === "edit" ? (STEPS[step]?.later ? "settings" : "profile") : view) ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  document.getElementById("me").replaceChildren(h("span", null, me.name || "My profile"), avatar());
  document.getElementById("place").textContent = data.regionName;
  const bad = data.sources.filter(s => !s.ok);
  document.getElementById("foot").replaceChildren(
    h("p", null, "Details can change, so please check with the organiser before you go."), h("button", { className: "plain footlink", onclick: () => go("privacy") }, "Your privacy"),
    h("details", null, h("summary", null, "Where these events come from", icon("next")),
      h("p", null, `Events last gathered ${new Date(data.updated).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}.`),
    bad.length ? h("p", null, `We could not reach ${bad.map(s => s.name).join(", ")} last time, so those listings may be out of date.`) : "",
    h("p", null, "Listings from: ", data.sources.map((s, i) => [i ? ", " : "", h("a", { href: safe(s.url), target: "_blank", rel: "noopener noreferrer" }, s.name)]).flat(), ".")));
}
function toTop() { scrollTo({ top: 0, behavior: "instant" }); main.focus({ preventScroll: true }); }
// Remember the place on this page, so Back returns to the same spot.
const keepPlace = () => history.replaceState({ ...history.state, y: scrollY, key: document.activeElement?.dataset.key }, "");
function go(v) { keepPlace(); statusBox.textContent = ""; if (v === "start") step = 0; if (v === "home") { board = null; boardSize = 0; } if (v !== "event") lastPicks = []; view = v; history.pushState({ v, step, id: current, inside: true }, "", "#" + (v === "event" ? "event/" + current : v)); draw(); toTop(); }
function openEvent(e) { if (view === "find") lastPicks = picks; current = e.id; go("event"); }
/// Reads the address, for links opened in a new tab or sent by a friend.
function fromHash() {
  const at = location.hash.slice(1), id = at.match(/^event\/(\w+)$/)?.[1];
  return id ? { v: "event", id } : { v: ["find", "calendar", "profile", "settings", "privacy"].includes(at) ? at : "home" };
}
history.scrollRestoration = "manual";
addEventListener("popstate", e => {
  if (locked) { if (sheet.open) return hideSheet(); if (e.state?.v !== "login") history.pushState({ v: "login" }, "", "#login"); return; }
  if (!data) return; const s = e.state || fromHash(); if (!e.state) history.replaceState(s, "");
  if (sheet.open) { hideSheet(); if (s.v === view) return; }
  if (s.sheet) return history.back(); // a closed sheet is not a place to go back to
  if (s.v === "login") s.v = "home";
  view = VIEWS[s.v] ? s.v : "home"; step = s.step || 0; if (s.id) current = s.id; draw();
  if (s.y == null) toTop(); else { if (!refocus(s.key)) main.focus({ preventScroll: true }); scrollTo({ top: s.y, behavior: "instant" }); }
});
document.querySelectorAll("header [data-view]").forEach(b => b.addEventListener("click", () => go(b.dataset.view)));

(async () => {
  locked = load("vault", null) || load("out", null); if (locked) { locked = { name: locked.name, size: locked.size, look: locked.look }; me = { ...DEFAULT, ...locked }; going = {}; photo = ""; }
  looks();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  try {
    regions = await (await fetch("data/regions.json")).json();
    if (!regions.some(r => r.id === me.region)) me.region = regions[0].id;
    while (!await getData()) { main.textContent = "Gathering events for the first time. This takes about a minute."; await new Promise(r => setTimeout(r, 3000)); }
    // New people, and anyone with a profile from before these questions existed, start with the profile.
    if (awayTooLong()) await logOut(); touch();
    const at = fromHash(); if (locked) after = at;
    view = locked ? "login" : at.v === "event" ? "event" : !me.v || (!me.set && !me.met) ? "start" : at.v; current = at.id || null;
    history.replaceState({ v: view, step: 0, id: current }, "", view === "event" ? location.hash : "#" + view);
    if (!locked) { seen(); remind(); } draw(); setInterval(poll, 15 * 60 * 1000);
  } catch (x) { console.error(x); main.textContent = "Sorry, the events could not be loaded. Please check your connection, then refresh this page."; }
})();
