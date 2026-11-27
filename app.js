// Tamanna's Kitchen: renders data.js. Ticks, additions and removals made on the page
// are saved in this browser only (localStorage), layered over data.js.
(() => {
  const $ = (s) => document.querySelector(s);
  const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const now = new Date();
  const thisMonth = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
  const today = thisMonth + "-" + String(now.getDate()).padStart(2, "0");
  const EMOJI = [
    ["cake","🎂"],["cookie","🍪"],["pancake","🥞"],["pasta","🍝"],["halwa","🥕"],["carrot","🥕"],["soya","🫘"],
    ["pakod","🧆"],["pakor","🧆"],["aloo","🥔"],["potato","🥔"],["biryani","🍛"],["curry","🍛"],["masala","🍛"],["korma","🍛"],
    ["brownie","🍫"],["chocolate","🍫"],["muffin","🧁"],["cupcake","🧁"],["pie","🥧"],["tart","🥧"],["bread","🍞"],["pizza","🍕"],
    ["soup","🍲"],["salad","🥗"],["rice","🍚"],["egg","🍳"],["chicken","🍗"],["roast","🍗"],["fish","🐟"],["prawn","🍤"],["noodle","🍜"]
  ];
  const pick = (name) => { const n = (name || "").toLowerCase(); for (const [k, e] of EMOJI) if (n.includes(k)) return e; return "🍽️"; };
  const KINDS = ["Baked", "Cooked", "Fried"];
  const LEVELS = ["Easy", "Showy", "Showstopper"];
  const clean = (v, max) => String(v ?? "").trim().slice(0, max);
  const BASE = window.KITCHEN || { made: [], wishlist: [] };

  // Local layer
  const KEY = "tamannas-kitchen-v1";
  let local = { made: [], wish: [], removed: [] };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "null");
    if (s) local = { made: s.made || [], wish: s.wish || [], removed: s.removed || [] };
  } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(local)); } catch (e) {} };

  let made = [], wish = [], filter = "All";
  function rebuild() {
    const gone = new Set(local.removed);
    made = [...BASE.made, ...local.made].filter((d) => !gone.has(d.id));
    wish = [...BASE.wishlist, ...local.wish].filter((d) => !gone.has(d.id));
    renderMade(); renderWish();
  }
  function removeItem(id) {
    local.made = local.made.filter((x) => x.id !== id);
    local.wish = local.wish.filter((x) => x.id !== id);
    if (id.startsWith("m-") || id.startsWith("w-")) local.removed.push(id);
    save(); rebuild();
  }
  const newId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2400); }
  function monthOf(d) { return typeof d === "string" ? d.slice(0, 7) : ""; }
  function whenText(d) {
    if (typeof d !== "string" || d.length < 7) return "";
    const m = MONTHS[Number(d.slice(5, 7)) - 1] || "";
    if (d.length >= 10) return Number(d.slice(8, 10)) + " " + m.slice(0, 3) + " " + d.slice(0, 4);
    return m + " " + d.slice(0, 4);
  }

  // Two-tap remove
  function removeButton(onConfirm) {
    const b = el("button", "remove", "Remove"); b.type = "button";
    b.addEventListener("click", () => {
      if (!b.classList.contains("armed")) {
        b.classList.add("armed"); b.textContent = "Tap again";
        b._t = setTimeout(() => { b.classList.remove("armed"); b.textContent = "Remove"; }, 3000);
        return;
      }
      clearTimeout(b._t); onConfirm();
    });
    return b;
  }

  function dishCard(d) {
    const kind = KINDS.includes(d.kind) ? d.kind : "Cooked";
    const a = el("article", "dish");
    const plate = el("div", "plate " + kind, d.emoji || pick(d.name)); plate.setAttribute("aria-hidden", "true");
    const body = el("div", "dish-body");
    body.append(el("p", "course", [clean(d.course, 20), kind].filter(Boolean).join(" · ")));
    body.append(el("h3", null, clean(d.name, 80) || "A lovely dish"));
    if (d.note) body.append(el("p", "note", clean(d.note, 140)));
    const w = whenText(d.date); if (w) body.append(el("p", "when", w));
    a.append(plate, body, removeButton(() => { removeItem(d.id); toast("Removed from your table"); }));
    return a;
  }

  function renderMade() {
    const sorted = [...made].sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.added || 0) - (a.added || 0));
    const shown = sorted.filter((d) => filter === "All" || d.kind === filter);
    const cur = shown.filter((d) => monthOf(d.date) === thisMonth);
    const old = shown.filter((d) => monthOf(d.date) !== thisMonth);
    const grid = $("#made-grid"); grid.replaceChildren();
    if (!cur.length) {
      const e = el("div", "empty");
      e.append(el("b", null, filter === "All" ? "The table is waiting" : "Nothing " + filter.toLowerCase() + " yet this month"));
      e.append(document.createTextNode("Add your first dish below, or tick one off the wishlist."));
      grid.append(e);
    } else cur.forEach((d) => grid.append(dishCard(d)));
    $("#earlier").hidden = !old.length;
    const eg = $("#earlier-grid"); eg.replaceChildren(); old.forEach((d) => eg.append(dishCard(d)));
    renderTally();
  }

  function wishRow(w) {
    const li = el("li", "wish");
    const tick = el("button", "tick"); tick.type = "button";
    tick.setAttribute("aria-label", "Mark " + clean(w.name, 80) + " as made");
    tick.innerHTML = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    tick.addEventListener("click", () => markMade(w));
    const emo = el("span", "emoji", w.emoji || pick(w.name)); emo.setAttribute("aria-hidden", "true");
    const text = el("div", "wish-text");
    text.append(el("h3", null, clean(w.name, 80)));
    const meta = el("div", "meta");
    if (w.cuisine) meta.append(el("span", "cuisine", clean(w.cuisine, 30)));
    const t = Number(w.time) || 0;
    if (t > 0) meta.append(el("span", null, t >= 60 ? (Math.floor(t / 60) + " hr" + (t % 60 ? " " + (t % 60) + " min" : "")) : t + " min"));
    const lvl = Math.min(3, Math.max(1, Number(w.level) || 2));
    const eff = el("span", "effort"); eff.setAttribute("aria-label", LEVELS[lvl - 1]); eff.title = LEVELS[lvl - 1];
    for (let i = 1; i <= 3; i++) eff.append(el("i", i <= lvl ? "on" : ""));
    meta.append(eff, el("span", null, LEVELS[lvl - 1]));
    text.append(meta);
    if (w.note) text.append(el("p", "note", clean(w.note, 140)));
    li.append(tick, emo, text, removeButton(() => { removeItem(w.id); toast("Taken off the menu"); }));
    return li;
  }

  function renderWish() {
    const list = $("#wishlist"); list.replaceChildren();
    const sorted = [...wish].sort((a, b) => (a.added || 0) - (b.added || 0));
    if (!sorted.length) {
      const e = el("li", "empty"); e.style.border = "0";
      e.append(el("b", null, "The menu is clear"));
      e.append(document.createTextNode("Add the next fancy dish you want to try below."));
      list.append(e);
    } else sorted.forEach((w) => list.append(wishRow(w)));
    renderTally();
  }

  function renderTally() {
    const cur = made.filter((d) => monthOf(d.date) === thisMonth);
    $("#t-month").textContent = cur.length;
    $("#t-baked").textContent = cur.filter((d) => d.kind === "Baked").length;
    $("#t-wish").textContent = wish.length;
    const next = [...wish].sort((a, b) => (a.added || 0) - (b.added || 0))[0];
    $("#t-next").textContent = next ? clean(next.name, 80) : "Anything you like";
  }

  function markMade(w) {
    local.made.push({
      id: newId("lm-"), name: clean(w.name, 80), kind: KINDS.includes(w.kind) ? w.kind : "Cooked", course: "Main",
      note: clean(w.note, 140), emoji: w.emoji || pick(w.name), date: today, added: Date.now()
    });
    removeItem(w.id);
    toast(clean(w.name, 40) + " is on this month's table");
  }

  // Filters
  document.querySelectorAll(".chip").forEach((c) => c.addEventListener("click", () => {
    filter = c.dataset.filter;
    document.querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
    renderMade();
  }));

  // Forms
  $("#m-date").value = today;
  $("#add-made").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const name = clean($("#m-name").value, 80); if (!name) return;
    local.made.push({
      id: newId("lm-"), name, kind: $("#m-kind").value, course: $("#m-course").value, note: clean($("#m-note").value, 140),
      emoji: pick(name), date: $("#m-date").value || today, added: Date.now()
    });
    save(); rebuild();
    ev.target.reset(); $("#m-date").value = today; toast(name + " is on the table");
  });
  $("#add-wish").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const name = clean($("#w-name").value, 80); if (!name) return;
    local.wish.push({
      id: newId("lw-"), name, cuisine: clean($("#w-cuisine").value, 30), kind: $("#w-kind").value,
      time: Math.max(0, Math.round(Number($("#w-time").value) || 0)), level: Number($("#w-level").value) || 2,
      note: clean($("#w-note").value, 140), emoji: pick(name), added: Date.now()
    });
    save(); rebuild();
    ev.target.reset(); toast(name + " added to the menu");
  });

  // Header month
  const mName = MONTHS[now.getMonth()];
  $("#month-name").textContent = mName;
  $("#eyebrow").textContent = "The house menu · " + mName + " " + now.getFullYear();
  $("#t-month-label").textContent = "Made in " + mName;

  rebuild();
})();
