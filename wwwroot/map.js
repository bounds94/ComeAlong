"use strict";
// A small map: drag, pinch, wheel, buttons or arrow keys. Tiles are from OpenStreetMap.
const TILE = 256, MINZ = 10, MAXZ = 18;
const px = (lat, lng, z) => { const s = TILE * 2 ** z, r = lat * Math.PI / 180; return [(lng + 180) / 360 * s, (1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * s]; };
const ll = (x, y, z) => { const s = TILE * 2 ** z; return [Math.atan(Math.sinh(Math.PI * (1 - 2 * y / s))) * 180 / Math.PI, x / s * 360 - 180]; };

/// places: [{ lat, lng, name, count, mine }]. onPick is given the places under the chosen pin.
function makeMap(el, places, at, onPick, onMove) {
  const tiles = document.createElement("div"), pins = document.createElement("div"), live = new Map(), touch = new Map();
  tiles.className = "tiles"; pins.className = "pins"; tiles.setAttribute("aria-hidden", "true"); el.append(tiles, pins);
  let { lat, lng, z } = at || {}, chosen = null, gap = 0, moved = 0, queued = false;

  function fit(list) {
    if (!list.length) { [lat, lng, z] = [53.381, -1.47, 12]; return paint(); }
    const la = list.map(p => p.lat), lo = list.map(p => p.lng), w = el.clientWidth - 90, h = el.clientHeight - 110;
    for (z = 16; z > MINZ; z--) { const a = px(Math.max(...la), Math.min(...lo), z), b = px(Math.min(...la), Math.max(...lo), z); if (b[0] - a[0] <= w && b[1] - a[1] <= h) break; }
    const a = px(Math.max(...la), Math.min(...lo), z), b = px(Math.min(...la), Math.max(...lo), z);
    [lat, lng] = ll((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z); paint();
  }
  function zoom(n, x = el.clientWidth / 2, y = el.clientHeight / 2) {
    const to = Math.min(MAXZ, Math.max(MINZ, z + n)); if (to === z) return;
    const dx = x - el.clientWidth / 2, dy = y - el.clientHeight / 2, c = px(lat, lng, z), hold = ll(c[0] + dx, c[1] + dy, z), n2 = px(...hold, to);
    z = to; [lat, lng] = ll(n2[0] - dx, n2[1] - dy, z); paint();
  }
  function pan(dx, dy) { const c = px(lat, lng, z); [lat, lng] = ll(c[0] - dx, c[1] - dy, z); if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; paint(); }); } }

  function groups(ox, oy) {
    const out = [];
    for (const p of places) {
      const [x, y] = px(p.lat, p.lng, z), near = out.find(g => Math.hypot(g.x - (x - ox), g.y - (y - oy)) < 46);
      if (near) near.places.push(p); else out.push({ x: x - ox, y: y - oy, places: [p] });
    }
    return out;
  }
  function paint() {
    const w = el.clientWidth, h = el.clientHeight; if (!w) return;
    const c = px(lat, lng, z), ox = Math.round(c[0] - w / 2), oy = Math.round(c[1] - h / 2), want = new Set(), most = 2 ** z;
    for (let x = Math.floor(ox / TILE); x <= (ox + w) / TILE; x++) for (let y = Math.floor(oy / TILE); y <= (oy + h) / TILE; y++) {
      if (x < 0 || y < 0 || x >= most || y >= most) continue;
      const k = `${z}/${x}/${y}`; want.add(k);
      let t = live.get(k); if (!t) { t = new Image(); t.alt = ""; t.draggable = false; t.onerror = () => el.classList.add("notiles"); t.onload = () => el.classList.remove("notiles"); t.src = `https://tile.openstreetmap.org/${k}.png`; live.set(k, t); tiles.append(t); }
      t.style.transform = `translate(${x * TILE - ox}px,${y * TILE - oy}px)`;
    }
    for (const [k, t] of live) if (!want.has(k)) { t.remove(); live.delete(k); }
    const focus = pins.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    pins.replaceChildren(...groups(ox, oy).filter(g => g.x > -30 && g.y > -10 && g.x < w + 30 && g.y < h + 50).map(g => {
      const n = g.places.reduce((t, p) => t + p.count, 0), b = document.createElement("button"), key = g.places[0].name;
      b.type = "button"; b.textContent = n; b.dataset.k = key; b.style.transform = `translate(${g.x}px,${g.y}px) translate(-50%,-100%)`;
      b.className = (g.places.length > 1 ? "many" : "") + (g.places.some(p => p.mine) ? " mine" : "") + (chosen && g.places.some(p => chosen.includes(p)) ? " on" : "");
      b.setAttribute("aria-label", g.places.length > 1 ? `${g.places.length} venues close together, ${n} events` : `${key}, ${n} ${n === 1 ? "event" : "events"}`);
      b.onclick = e => { if (e.detail && moved > 6) return; // detail is 0 for keyboard and screen reader presses
        const spread = g.places.some(p => Math.hypot(p.lat - g.places[0].lat, p.lng - g.places[0].lng) > .0003);
        if (spread && z < 17) { fit(g.places); (pins.querySelector("button") || el).focus({ preventScroll: true }); return; }
        chosen = g.places; paint(); onPick(g.places); };
      return b;
    }));
    if (focus) [...pins.children].find(b => b.dataset.k === focus)?.focus({ preventScroll: true });
    onMove({ lat, lng, z });
  }

  // Capture only once a drag begins, so a plain press still reaches the pin underneath.
  const spanOf = () => { const [a, b] = [...touch.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  el.addEventListener("pointerdown", e => { if (e.target.closest(".mapctl")) return; if (!touch.size) moved = 0; touch.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (touch.size === 2) gap = spanOf(); });
  el.addEventListener("pointermove", e => {
    const p = touch.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (touch.size === 2) { const now = spanOf(), box = el.getBoundingClientRect(), [a, b] = [...touch.values()]; if (now > gap * 1.5 || now < gap / 1.5) { zoom(now > gap ? 1 : -1, (a.x + b.x) / 2 - box.left, (a.y + b.y) / 2 - box.top); gap = now; } return; }
    if (moved > 6) { if (!el.hasPointerCapture(e.pointerId)) el.setPointerCapture(e.pointerId); pan(dx, dy); }
  });
  for (const t of ["pointerup", "pointercancel"]) el.addEventListener(t, e => touch.delete(e.pointerId));
  let lastWheel = 0;
  el.addEventListener("wheel", e => { e.preventDefault(); if (e.timeStamp - lastWheel < 180) return; lastWheel = e.timeStamp; const b = el.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1 : -1, e.clientX - b.left, e.clientY - b.top); }, { passive: false });
  el.addEventListener("keydown", e => { const m = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key]; if (m) { e.preventDefault(); pan(...m); } else if (e.key === "+" || e.key === "=") zoom(1); else if (e.key === "-") zoom(-1); });
  const watch = new ResizeObserver(() => el.isConnected ? paint() : watch.disconnect()); watch.observe(el);
  return { zoom, all: () => fit(places), start: () => at ? paint() : fit(places), set(p) { places = p; chosen = null; paint(); } };
}
