/* State, lookups, the weekly cycle, layout, routing, events */

const KEY = "chattcoop-proto";
let S = null;
const ACT = {};

/* ---------- helpers ---------- */

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const r2 = n => Math.round(n * 100) / 100;
const money = n => (n < 0 ? "-" : "") + "$" + Math.abs(r2(n)).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const money0 = n => "$" + Math.round(n).toLocaleString("en-US");
const pad4 = n => String(n).padStart(4, "0");
const ico = (id, cls) => `<svg class="${cls || ""}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const uid = p => p + Math.random().toString(36).slice(2, 9);
const initials = n => String(n || "?").split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
function val(id) { const el = document.getElementById(id); if (!el) return ""; return el.type === "checkbox" ? el.checked : el.value.trim(); }

/* ---------- dates ---------- */

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DOWL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function dt(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
function isoOf(x) { return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); }
function addDays(s, n) { const x = dt(s); x.setDate(x.getDate() + n); return isoOf(x); }
function md(s) { const x = dt(s); return MON[x.getMonth()] + " " + x.getDate(); }
const weekLabel = w => "Week of " + md(w);
const fridayOf = w => addDays(w, 5);
function clock() { const d = new Date(), h = d.getHours(); return ((h % 12) || 12) + ":" + String(d.getMinutes()).padStart(2, "0") + (h < 12 ? "am" : "pm"); }

/* ---------- state ---------- */

function load() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || S.v !== SEED_VERSION) { S = seed(); save(); }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
function commit() { save(); render(true); }

/* ---------- lookups ---------- */

const me = () => S.people.find(p => p.id === S.session) || null;
const person = id => S.people.find(p => p.id === id);
const vendor = id => S.vendors.find(v => v.id === id);
const product = id => S.products.find(p => p.id === id);
const order = id => S.orders.find(o => o.id === id);
const has = (u, role) => !!(u && u.roles && u.roles.includes(role));
const isOwner = u => !!(u && u.owner);
const ownerPrice = p => r2(p.price * (100 - S.settings.ownerDiscount) / 100);
const priceFor = (p, who) => isOwner(who) ? ownerPrice(p) : p.price;
const isCold = p => p && (p.cat === "Eggs & dairy" || p.cat === "Meat");
const areaOf = h => AREAS[h] || "Other";
const ownerCount = () => S.people.filter(p => p.owner).length;
const ownerEquity = () => S.people.reduce((a, p) => a + (p.owner ? p.owner.paid : 0), 0);
const drivers = () => S.people.filter(p => has(p, "driver"));
const hoods = () => [...new Set(Object.keys(AREAS).concat(S.people.map(p => p.hood).filter(Boolean)))].sort();
const categories = () => [...new Set(S.products.map(p => p.cat))];
const nameOf = pid => { const p = person(pid); return p ? p.name : "Walk-in"; };

function weekOrders(w) { w = w || S.week.id; return S.orders.filter(o => o.week === w && o.status !== "cancelled"); }
function soldOf(pid, w) {
  return weekOrders(w).filter(o => o.source !== "register").reduce((a, o) => {
    const it = o.items.find(i => i.pid === pid); return a + (it ? it.qty : 0);
  }, 0);
}
const leftOf = p => Math.max(0, (p.avail || 0) - soldOf(p.id));
function inShop(p) { const v = vendor(p.vid); return p.active && v && v.posted && (p.avail || 0) > 0; }
const itemsTotal = o => o.items.reduce((a, i) => a + i.price * i.qty, 0);
const regTotal = o => o.items.reduce((a, i) => a + i.reg * i.qty, 0);
const orderTotal = o => itemsTotal(o) + (o.fee || 0) + (o.roundup || 0);
function snapPart(o) {
  if (o.pay !== "snap") return 0;
  return o.items.reduce((a, i) => { const p = product(i.pid); return a + (p && p.snap ? i.price * i.qty : 0); }, 0);
}
function roundUp(x) { const r = r2(Math.ceil(x) - x); return r === 0 ? 1 : r; }

function getLabel(g) {
  if (!g) return "";
  if (g.type === "delivery") return "Delivery";
  if (g.type === "inperson") return "At the register";
  const s = S.settings.spots.find(x => x.id === g.spot);
  return s ? s.name + " pickup" : "Pickup";
}
function getWhen(g) {
  if (!g) return "";
  if (g.type === "delivery") return S.settings.deliveryWhen;
  const s = S.settings.spots.find(x => x.id === g.spot);
  return s ? s.when : "";
}
function getOptions(selected) {
  const o = S.settings.spots.map(s => ({ key: "spot:" + s.id, label: s.name + " pickup", sub: s.when }));
  o.push({ key: "delivery", label: "Bring it to me", sub: S.settings.deliveryWhen + ", " + money0(S.settings.deliveryFee) });
  return o.map(x => Object.assign(x, { on: x.key === selected }));
}
const getKey = g => g.type === "delivery" ? "delivery" : "spot:" + g.spot;
const keyToGet = k => k === "delivery" ? { type: "delivery" } : { type: "pickup", spot: k.slice(5) };

function makeOrder(pid, items, get, pay, source) {
  const who = person(pid);
  const o = {
    id: uid("o"), no: S.nextNo++, week: S.week.id, pid,
    items: items.filter(i => i.qty > 0).map(i => { const p = product(i.pid); return { pid: i.pid, qty: i.qty, price: priceFor(p, who), reg: p.price }; }),
    get, pay, fee: get.type === "delivery" ? S.settings.deliveryFee : 0, roundup: 0,
    source, status: source === "register" ? "done" : "placed", created: Date.now()
  };
  S.orders.push(o);
  return o;
}
function setItem(o, pid, qty) {
  const it = o.items.find(i => i.pid === pid);
  if (it) { it.qty = qty; if (qty <= 0) o.items = o.items.filter(i => i !== it); }
  else if (qty > 0) { const p = product(pid); o.items.push({ pid, qty, price: priceFor(p, person(o.pid)), reg: p.price }); }
}

function newPerson(f) {
  const p = { id: uid("p"), name: f.name, phone: f.phone || "", hood: f.hood || "", addr: f.addr || "", note: "", roles: ["customer"], pay: { snap: !!f.snap, card: null } };
  S.people.push(p);
  return p;
}
function makeOwner(p, share) {
  p.owner = { no: S.nextOwner++, share, paid: share === "200" ? 200 : share === "20" ? 20 : share === "plan40" ? 40 : 20, joined: isoOf(new Date()) };
  if (!has(p, "customer")) p.roles.push("customer");
}

const STATUS = { placed: ["Placed", ""], packed: ["Packed", "teal"], out: ["On the way", "carrot"], ready: ["Ready for pickup", "carrot"], done: ["Done", "ok"], cancelled: ["Cancelled", "warn"] };
function statusPill(o) {
  let [t, k] = STATUS[o.status] || ["", ""];
  if (o.status === "done") t = o.source === "register" ? "Paid" : o.get.type === "delivery" ? "Delivered" : "Picked up";
  if (o.flag && o.status === "out") { t = o.flag; k = "warn"; }
  return `<span class="pill ${k}">${esc(t)}</span>`;
}

/* ---------- boxes ---------- */

function boxDue(p, w) {
  const b = p.box;
  if (!b || !b.active) return false;
  if (b.cadence !== "biweekly") return true;
  const diff = Math.round((dt(w) - dt(b.start)) / (7 * 864e5));
  return diff % 2 === 0;
}
const boxOrder = pid => S.orders.find(o => o.week === S.week.id && o.pid === pid && o.source === "box" && o.status !== "cancelled");
function makeBoxOrder(p) {
  const items = p.box.items.filter(i => { const pr = product(i.pid); return pr && pr.active; }).map(i => ({ pid: i.pid, qty: i.qty }));
  return makeOrder(p.id, items, Object.assign({}, p.box.get), p.pay && p.pay.snap ? "snap" : "card", "box");
}
function genBoxOrders() {
  S.people.forEach(p => {
    if (boxDue(p, S.week.id) && !(p.box.skips || []).includes(S.week.id) && !boxOrder(p.id)) makeBoxOrder(p);
  });
}

/* ---------- the weekly cycle ---------- */

const PHASES = [
  { id: "open", label: "Orders open", jump: "Jump to Thursday" },
  { id: "closed", label: "Orders closed", jump: "Jump to Friday" },
  { id: "delivering", label: "Delivery day", jump: "Jump to Monday" },
  { id: "payday", label: "Payday", jump: "Jump to next Sunday" }
];
const phase = () => S.week.phase;
const phaseInfo = () => PHASES.find(p => p.id === S.week.phase);

function buildRoutes() {
  S.routes = S.routes.filter(r => r.week !== S.week.id);
  const groups = {};
  weekOrders().filter(o => o.get.type === "delivery").forEach(o => {
    const a = areaOf((person(o.pid) || {}).hood);
    (groups[a] = groups[a] || []).push(o.id);
  });
  const free = drivers().filter(d => d.driver && d.driver.weeks.includes(S.week.id));
  const used = new Set();
  Object.keys(groups).sort().forEach(a => {
    const stops = groups[a];
    for (let k = 0; k < stops.length; k += 10) {
      const d = free.find(x => !used.has(x.id) && x.driver.area === a);
      if (d) used.add(d.id);
      S.routes.push({ id: uid("r"), week: S.week.id, name: a + (stops.length > 10 ? " " + (k / 10 + 1) : ""), area: a, driver: d ? d.id : null, stops: stops.slice(k, k + 10) });
    }
  });
}
function vendorSold(vid, w) {
  return weekOrders(w).reduce((a, o) => a + o.items.reduce((b, i) => { const p = product(i.pid); return b + (p && p.vid === vid ? i.reg * i.qty : 0); }, 0), 0);
}
const vendorPayout = sold => r2(sold * (100 - S.settings.coopCut) / 100);
function weekSummary(w) {
  const os = weekOrders(w);
  const sum = f => os.reduce((a, o) => a + f(o), 0);
  const sales = sum(orderTotal), payouts = S.vendors.reduce((a, v) => a + vendorPayout(vendorSold(v.id, w)), 0), round = sum(o => o.roundup || 0);
  return {
    orders: os.length, sales, snap: sum(snapPart), payouts, roundups: round, kept: sales - payouts - round,
    online: sum(o => o.source === "online" ? orderTotal(o) : 0), boxes: sum(o => o.source === "box" ? orderTotal(o) : 0),
    register: sum(o => o.source === "register" ? orderTotal(o) : 0), discounts: sum(o => regTotal(o) - itemsTotal(o))
  };
}

function closeOrders() { S.week.phase = "closed"; buildRoutes(); }
function startDelivery() {
  S.week.phase = "delivering";
  weekOrders().forEach(o => { if (o.source !== "register" && (o.status === "placed" || o.status === "packed")) o.status = o.get.type === "delivery" ? "out" : "ready"; });
}
function finishWeek() {
  S.week.phase = "payday";
  weekOrders().forEach(o => { if (o.status === "out" || o.status === "ready") { o.status = "done"; delete o.flag; } });
  S.payouts = S.payouts.filter(p => p.week !== S.week.id);
  S.vendors.forEach(v => { const sold = vendorSold(v.id); if (sold > 0) S.payouts.push({ week: S.week.id, vid: v.id, sold, payout: vendorPayout(sold), status: "due" }); });
}
function sendPayouts() { S.payouts.filter(p => p.week === S.week.id).forEach(p => { p.status = "paid"; }); }
function openNextWeek() {
  sendPayouts();
  const s = weekSummary();
  S.history.unshift({ week: S.week.id, orders: s.orders, sales: s.sales, snap: s.snap, kept: s.kept, paid: s.payouts });
  S.week = { id: addDays(S.week.id, 7), phase: "open" };
  S.vendors.forEach(v => { v.posted = !!v.repeat; });
  genBoxOrders();
}
function advance() {
  const p = phase();
  if (p === "open") { closeOrders(); toast("It's Thursday. Orders are closed and routes are built."); }
  else if (p === "closed") { startDelivery(); toast("It's Friday. Drivers are out."); }
  else if (p === "delivering") { finishWeek(); toast("It's Monday. Vendor payouts are ready."); }
  else { openNextWeek(); toast(weekLabel(S.week.id) + " is open."); }
  commit();
}
ACT.advance = advance;
ACT.reset = () => { localStorage.removeItem(KEY); S = seed(); save(); location.hash = "#/login"; render(); toast("Demo reset"); };

/* ---------- layout ---------- */

function homeOf(u) {
  if (!u) return "#/login";
  if (has(u, "admin")) return "#/admin/today";
  if (has(u, "vendor")) return "#/vendor/home";
  if (has(u, "driver")) return "#/driver/today";
  return "#/shop";
}
function roleLabel(u) {
  if (has(u, "admin")) return "runs the co-op";
  if (has(u, "vendor")) return (vendor(u.vid) || {}).name || "vendor";
  if (has(u, "driver")) return "driver";
  return isOwner(u) ? "owner #" + pad4(u.owner.no) : "customer";
}
function demoBar() {
  const u = me(), ph = phaseInfo();
  return `<header class="mock">
    <a class="tag" href="#/login">chattcoopOS</a>
    <a class="dchip" href="#/login">${u ? `<b>${esc(u.name)}</b>${esc(roleLabel(u))}` : "<b>Pick a person</b>"}</a>
    <span class="dchip"><b>${weekLabel(S.week.id)}</b>${ph.label}</span>
    <button class="dchip go" data-act="advance">${ph.jump} ›</button>
    <button class="dchip end" data-act="reset">Reset demo</button>
  </header>`;
}

const NAVI = {
  today: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4"/>',
  orders: '<path d="M6 3h12l-1 18H7z"/><path d="M9 7h6M9 11h6"/>',
  vendors: '<path d="M3 10l2-6h14l2 6"/><path d="M4 10v10h16V10"/><path d="M3 10c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-4 3.4-6 6.5-6s5.7 2 6.5 6"/><circle cx="17" cy="9" r="2.6"/><path d="M17 14c2.5 0 4 1.6 4.6 4.5"/>',
  truck: '<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  money: '<rect x="2" y="6" width="20" height="13" rx="2.5"/><circle cx="12" cy="12.5" r="3"/><path d="M6 6V4h12v2"/>',
  storage: '<rect x="5" y="2" width="14" height="20" rx="2.5"/><path d="M5 9h14M8 5v2M8 12v4"/>',
  register: '<rect x="3" y="3" width="18" height="12" rx="2.5"/><path d="M7 19h10M12 15v4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  shop: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  home: '<path d="M3 11l9-7 9 7v9H3z"/><path d="M9 20v-6h6v6"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  page: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>',
  cal: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4M8 14h3"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'
};
const navIcon = k => `<svg class="navi" viewBox="0 0 24 24">${NAVI[k] || ""}</svg>`;

/* o: { org, sub, nav:[{k,label,href,icon,sep}], active, body, base, narrow } */
function shell(o) {
  const u = me();
  const side = `<aside class="side">
    <div class="org"><img src="../assets/seal.png" alt=""><div><b>${esc(o.org)}</b><span>${esc(o.sub)}</span></div></div>
    ${o.nav.map(n => (n.sep ? '<div class="sep"></div>' : "") + `<a class="nav ${n.k === o.active ? "on" : ""}" href="${n.href}">${navIcon(n.icon)}${esc(n.label)}</a>`).join("")}
    <div class="me"><i>${initials(u.name)}</i><div><b>${esc(u.name)}</b><a href="#/login">Switch person</a></div></div>
  </aside>`;
  let tabs = o.nav, more = false;
  if (tabs.length > 5) { tabs = tabs.slice(0, 4); more = true; }
  const moreOn = more && !tabs.some(n => n.k === o.active);
  const bar = `<nav class="tabbar">${tabs.map(n => `<a href="${n.href}" class="${n.k === o.active ? "on" : ""}">${navIcon(n.icon)}<span>${esc(n.label)}</span></a>`).join("")}${more ? `<a href="${o.base}/more" class="${moreOn ? "on" : ""}">${navIcon("more")}<span>More</span></a>` : ""}</nav>`;
  return `<div class="shell">${side}<main class="main${o.narrow ? " narrow" : ""}">${o.body}</main></div>${bar}`;
}
function morePage(nav) {
  return ptitle("More") + `<div class="panel"><div class="mini">${nav.slice(4).map(n => `<a class="it" href="${n.href}" style="text-decoration:none;color:inherit;padding:6px 0"><span style="display:flex;gap:10px;align-items:center">${navIcon(n.icon)}<b>${esc(n.label)}</b></span><span class="muted">›</span></a>`).join("")}
    <a class="it" href="#/login" style="text-decoration:none;color:inherit;padding:6px 0"><b>Switch person</b><span class="muted">›</span></a></div></div>`;
}
const ptitle = (h, sub, acts) => `<div class="ptitle"><div><h1>${h}</h1>${sub ? `<p>${sub}</p>` : ""}</div>${acts ? `<div class="acts">${acts}</div>` : ""}</div>`;
const nextCard = (k, h, p, acts) => `<div class="next"><div><div class="k">${k}</div><h2>${h}</h2>${p ? `<p>${p}</p>` : ""}</div>${acts ? `<div class="acts">${acts}</div>` : ""}</div>`;
const stepper = (dec, inc, id, q, maxed, extra) => `<div class="stepper"><button data-act="${dec}" data-id="${id}" ${extra || ""} aria-label="Less">−</button><span class="num">${q}</span><button data-act="${inc}" data-id="${id}" ${extra || ""} ${maxed ? "disabled" : ""} aria-label="More">+</button></div>`;
const optBtn = (act, key, label, sub, on, extra) => `<button class="opt${on ? " on" : ""}" data-act="${act}" data-k="${esc(key)}" ${extra || ""}><b>${esc(label)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</button>`;
const hoodList = () => `<datalist id="hoods">${hoods().map(h => `<option>${esc(h)}</option>`).join("")}</datalist>`;

function openModal(html) {
  const m = $("#modal");
  m.innerHTML = `<div class="modal">${html}</div>`;
  m.classList.add("on");
  const f = m.querySelector("input:not([type=checkbox]),select,textarea");
  if (f) f.focus();
}
function closeModal() { const m = $("#modal"); m.classList.remove("on"); m.innerHTML = ""; }
ACT.closeModal = closeModal;

let toastT;
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 2800); }

/* ---------- routing ---------- */

function parse() {
  const h = location.hash.replace(/^#\/?/, "");
  const [path, q] = h.split("?");
  return { parts: path.split("/").filter(Boolean), q: new URLSearchParams(q || "") };
}
function go(h) { location.hash = h; }
function need(role) {
  const u = me();
  if (!u) return pageLogin("Pick who you are first.");
  if (!has(u, role)) return `<div class="login"><h1>This part is for ${role === "admin" ? "the co-op team" : role + "s"}</h1><p class="muted">You're signed in as ${esc(u.name)}.</p><p style="margin-top:16px"><a class="btn soft" href="${homeOf(u)}">Go to my page</a> <a class="btn" href="#/login">Switch person</a></p></div>`;
  return null;
}
function render(keepScroll) {
  const y = window.scrollY;
  const { parts } = parse();
  const [a, b, c, d] = parts;
  const u = me();
  if (!a) { location.replace(homeOf(u)); return; }
  let html;
  try {
    switch (a) {
      case "login": html = pageLogin(); break;
      case "signup": html = site(pageSignup(), ""); break;
      case "shop": html = b === "farm" ? site(pageFarm(c), "farms") : site(pageShop(), "shop"); break;
      case "farms": html = site(pageFarms(), "farms"); break;
      case "cart": html = site(pageCart(), "cart"); break;
      case "join": html = site(pageJoin(), "join"); break;
      case "me": html = need("customer") || site(pageMe(b || "box"), "me"); break;
      case "vendor": html = need("vendor") || vendorRoute(u.vid, b || "home"); break;
      case "admin": html = need("admin") || adminRoute(b || "today", c, d); break;
      case "driver": html = need("driver") || driverRoute(b || "today"); break;
      default: html = pageLogin();
    }
  } catch (e) {
    console.error(e);
    html = `<div class="login"><h1>Something broke</h1><pre style="text-align:left;white-space:pre-wrap;font-size:12px">${esc(e.stack)}</pre></div>`;
  }
  $("#app").innerHTML = demoBar() + html;
  if (keepScroll) window.scrollTo(0, y);
}

/* ---------- login ---------- */

function pageLogin(msg) {
  const demo = S.people.filter(p => p.demo);
  return `<div class="login">
    <img src="../assets/seal.png" alt="">
    <h1>Who are you today?</h1>
    <p class="muted">${msg ? esc(msg) : "Everyone you pick sees their own side of the co-op."}</p>
    <div class="personas">
      ${demo.map(p => `<button class="persona" data-act="signIn" data-id="${p.id}"><span class="avatar">${initials(p.name)}</span><div><b>${esc(p.name)}</b><span>${esc(p.demo)}</span></div></button>`).join("")}
      <button class="persona" data-act="signIn" data-id=""><span class="avatar" style="background:var(--sage-deep)">?</span><div><b>Just looking</b><span>Browse the shop, no account</span></div></button>
    </div>
    <p style="margin-top:22px"><a href="#/signup">New here? Make an account</a></p>
  </div>`;
}
ACT.signIn = d => {
  S.session = d.id || null;
  CO = null;
  save();
  go(homeOf(me()));
};
ACT.signOut = () => { S.session = null; save(); go("#/login"); };

/* ---------- events ---------- */

function boot() {
  load();
  document.addEventListener("click", e => {
    const el = e.target.closest("[data-act]");
    if (!el || el.disabled) return;
    const f = ACT[el.dataset.act];
    if (!f) return;
    e.preventDefault();
    f(el.dataset, el, e);
  });
  document.addEventListener("change", e => {
    const el = e.target.closest("[data-chg]");
    if (!el) return;
    const f = ACT[el.dataset.chg];
    if (f) f(el.dataset, el, e);
  });
  document.addEventListener("input", e => {
    const el = e.target.closest("[data-inp]");
    if (!el) return;
    const f = ACT[el.dataset.inp];
    if (f) f(el.dataset, el, e);
  });
  $("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });
  window.addEventListener("hashchange", () => { closeModal(); render(); window.scrollTo(0, 0); });
  render();
}
