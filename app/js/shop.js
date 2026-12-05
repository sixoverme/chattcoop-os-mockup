/* Public website, checkout, and the customer's account */

let CO = null;
let SHOPCAT = "All";
let JOIN = "200";
const NEWBOX = {};

/* ---------- basket ---------- */

const cartKey = () => S.session || "guest";
function cart() { return S.carts[cartKey()] || (S.carts[cartKey()] = {}); }
function cartCount() { const c = S.carts[cartKey()] || {}; return Object.values(c).reduce((a, b) => a + b, 0); }
ACT.cartInc = d => {
  const p = product(d.id), c = cart();
  if ((c[d.id] || 0) >= leftOf(p)) return toast("That's all " + vendor(p.vid).name + " is bringing");
  c[d.id] = (c[d.id] || 0) + 1;
  commit();
};
ACT.cartDec = d => { const c = cart(); c[d.id] = Math.max(0, (c[d.id] || 0) - 1); if (!c[d.id]) delete c[d.id]; commit(); };
ACT.shopCat = d => { SHOPCAT = d.k; commit(); };

/* ---------- site frame ---------- */

function site(body, active) {
  const u = me(), cust = has(u, "customer");
  const links = [["#/shop", "Shop", "shop"], ["#/farms", "Farms", "farms"]];
  if (!isOwner(u)) links.push(["#/join", "Become an owner", "join"]);
  if (cust) links.push(["#/me/box", "My account", "me"]);
  let right = `<a class="signin" href="#/login">Sign in</a>`;
  if (u && !cust) right = `<a class="signin" href="${homeOf(u)}">Back to my side</a>`;
  if (cust) right = "";
  return `<div class="site-head"><div class="in">
      <a href="#/shop"><img src="../assets/logo.png" alt="The Chattanooga Community Co-op"></a>
      <nav class="site-nav">${links.map(l => `<a href="${l[0]}" class="${l[2] === active ? "on" : ""}">${l[1]}</a>`).join("")}</nav>
      ${right}
      <a href="#/cart" class="cart-btn">Basket <span class="count">${cartCount()}</span></a>
    </div></div>
    ${body}
    <footer class="site-foot"><div class="in"><img src="../assets/seal.png" alt=""><div><b>Community is our middle name.</b>Member-owned. Chattanooga, TN.</div></div></footer>`;
}
function ownersBand() {
  const n = ownerCount(), g = S.settings.ownerGoal;
  return `<div class="owners-band"><div class="in">
    <div><h3>${n.toLocaleString()} owners so far</h3><p>At ${g.toLocaleString()} we open the store.</p></div>
    <div><div class="bar"><i style="width:${Math.max(2, n / g * 100)}%"></i></div><div class="bar-label"><span>${n} owners</span><span>${g.toLocaleString()}</span></div></div>
    <a href="#/join" class="btn">Become an owner</a>
  </div></div>`;
}

/* ---------- shop ---------- */

function prodCard(p) {
  const u = me(), q = cart()[p.id] || 0, left = leftOf(p), open = phase() === "open", v = vendor(p.vid);
  const price = `<span class="own num">${money(ownerPrice(p))} <small>${isOwner(u) ? "your price" : "owners"}</small></span><span class="reg num">${money(p.price)}</span>`;
  let ctl;
  if (!open) ctl = `<span class="pill">Back Sunday</span>`;
  else if (q) ctl = stepper("cartDec", "cartInc", p.id, q, q >= left);
  else if (left <= 0) ctl = `<span class="pill warn">Sold out</span>`;
  else ctl = `<button class="btn soft small" data-act="cartInc" data-id="${p.id}">Add</button>`;
  const low = open && left > 0 && left <= 5 ? `<span class="pill carrot">${left} left</span>` : "<span></span>";
  return `<div class="card"><div class="art" style="background:${TINT[p.icon]}">${ico(p.icon)}</div><div class="body">
    <h4>${esc(p.name)}</h4><div class="meta">${esc(p.unit)} · <a href="#/shop/farm/${v.id}">${esc(v.name)}</a></div>
    <div class="price">${price}</div><div class="row">${low}${ctl}</div></div></div>`;
}
function pageShop() {
  const st = S.settings, open = phase() === "open";
  const prods = S.products.filter(inShop);
  const cats = ["All"].concat([...new Set(prods.map(p => p.cat))]);
  if (!cats.includes(SHOPCAT)) SHOPCAT = "All";
  const shown = prods.filter(p => SHOPCAT === "All" || p.cat === SHOPCAT);
  const farms = new Set(prods.map(p => p.vid)).size;
  return `${open ? "" : `<div class="banner">This week's orders are closed. The shop opens again Sunday.</div>`}
  <div class="hero">
    <div><h1>Grown up the road.<br>Packed by your neighbors.</h1>
      <p class="lede">${farms} farms this week. Owners pay ${st.ownerDiscount}% less on everything.</p>
      <div class="facts"><div class="fact"><b>Order by</b>${esc(st.closes)}</div>${st.spots.map(s => `<div class="fact"><b>${esc(s.name)}</b>${esc(s.when)}</div>`).join("")}<div class="fact"><b>Delivery</b>${money0(st.deliveryFee)} to your door</div></div>
    </div>
    <div class="crate">${["greens", "apple", "bread", "eggs", "sweetpot", "honey", "squash", "milk", "beef"].map(i => `<div>${ico(i)}</div>`).join("")}</div>
  </div>
  ${isOwner(me()) ? "" : ownersBand()}
  <div class="shop"><div class="shop-top"><div><h2>This week</h2><p>Order by ${esc(st.closes)}</p></div>
    <div class="chips">${cats.map(c => `<button class="chip${c === SHOPCAT ? " on" : ""}" data-act="shopCat" data-k="${esc(c)}">${esc(c)}</button>`).join("")}</div></div>
    <div class="grid">${shown.map(prodCard).join("") || `<div class="empty">Nothing posted yet this week.</div>`}</div>
  </div>`;
}
function pageFarms() {
  return `<div class="shop"><div class="shop-top"><div><h2>Our farms and makers</h2><p>Everyone here is within a couple hours' drive.</p></div></div>
  <div class="vgrid">${S.vendors.map(v => {
    const n = S.products.filter(p => p.vid === v.id && inShop(p)).length;
    return `<a class="vcard" href="#/shop/farm/${v.id}"><div class="band" style="background:${v.color}"><span>${ico(v.icon)}</span></div><div class="vb"><h4>${esc(v.name)}</h4><p>${esc(v.place)} · ${n ? n + " things this week" : "Back soon"}</p><p>${esc(v.story)}</p></div></a>`;
  }).join("")}</div></div>`;
}
function pageFarm(vid) {
  const v = vendor(vid);
  if (!v) return `<div class="shop"><div class="empty">No farm by that name.</div></div>`;
  const prods = S.products.filter(p => p.vid === v.id && inShop(p));
  return `<div class="farmhead" style="background:${v.color}"><div class="in"><div class="badge">${ico(v.icon)}</div><div><h1>${esc(v.name)}</h1><p>${esc(v.place)}</p><p>${esc(v.story)}</p></div></div></div>
  <div class="shop"><div class="shop-top"><div><h2>This week from ${esc(v.contact || v.name)}</h2></div></div>
  <div class="grid">${prods.map(prodCard).join("") || `<div class="empty">Nothing posted this week. Check back Sunday.</div>`}</div></div>`;
}

/* ---------- checkout ---------- */

function coDefaults() {
  const u = me();
  if (CO && CO.for === S.session) return CO;
  const last = u && S.orders.slice().reverse().find(o => o.pid === u.id && o.source !== "register");
  CO = { for: S.session, get: last ? Object.assign({}, last.get) : { type: "pickup", spot: S.settings.spots[0].id }, pay: u && u.pay && u.pay.snap ? "snap" : "card", roundup: true };
  return CO;
}
ACT.coGet = d => { coDefaults().get = keyToGet(d.k); commit(); };
ACT.coPay = d => { coDefaults().pay = d.k; commit(); };
ACT.coRound = (d, el) => { coDefaults().roundup = el.checked; commit(); };

function pageCart() {
  const u = me(), c = cart();
  const ids = Object.keys(c).filter(id => c[id] > 0 && product(id));
  if (!ids.length) return `<div class="acct"><div class="box done"><h2>Your basket is empty</h2><p>Collards, eggs and bread are waiting.</p><a class="btn primary" href="#/shop" style="margin-top:14px">Shop this week</a></div></div>`;
  if (u && !has(u, "customer")) return `<div class="acct"><div class="box done"><h2>Ordering is for customers</h2><p>Switch to Keisha or Sam to try checkout.</p><a class="btn soft" href="#/login" style="margin-top:14px">Switch person</a></div></div>`;
  const co = coDefaults(), open = phase() === "open";
  const lines = ids.map(id => ({ p: product(id), q: c[id] }));
  const items = lines.reduce((a, l) => a + priceFor(l.p, u) * l.q, 0);
  const reg = lines.reduce((a, l) => a + l.p.price * l.q, 0);
  const snap = lines.filter(l => l.p.snap).reduce((a, l) => a + priceFor(l.p, u) * l.q, 0);
  const fee = co.get.type === "delivery" ? S.settings.deliveryFee : 0;
  const ru = co.roundup ? roundUp(items + fee) : 0;
  const total = items + fee + ru;
  const needAddr = co.get.type === "delivery" && (!u || !u.addr);
  const guest = !u ? `<div class="box"><h3>About you</h3>
      <div class="fgrid"><div class="field"><label>Name</label><input id="gName" placeholder="First and last"></div>
      <div class="field"><label>Phone</label><input id="gPhone" inputmode="tel" placeholder="For pickup texts"></div></div>
      <div class="field"><label>Neighborhood</label><input id="gHood" list="hoods" placeholder="Start typing"></div>${hoodList()}
    </div>` : "";
  const savings = isOwner(u)
    ? `<div class="save"><span>Owner savings</span><span class="num">${money(reg - items)}</span></div>`
    : `<div class="muted"><span>Owners would save ${money(reg - lines.reduce((a, l) => a + ownerPrice(l.p) * l.q, 0))}</span><a href="#/join">Become one</a></div>`;
  return `<div class="wrap">
    <div><h1>Checkout</h1>
      ${guest}
      <div class="box"><h3>Getting it</h3><div class="opts">${getOptions(getKey(co.get)).map(o => optBtn("coGet", o.key, o.label, o.sub, o.on)).join("")}</div>
        ${needAddr ? `<div class="field" style="margin-top:12px"><label>Delivery address</label><input id="gAddr" placeholder="Street address"></div>` : ""}</div>
      <div class="box"><h3>Paying</h3><div class="opts">${optBtn("coPay", "snap", "SNAP EBT + card", "EBT covers the food", co.pay === "snap")}${optBtn("coPay", "card", "Card", "Debit or credit", co.pay === "card")}</div>
        ${co.pay === "snap" ? `<div class="split"><div><span>SNAP EBT</span><b class="num">${money(snap)}</b></div><div><span>Card</span><b class="num">${money(total - snap)}</b></div></div>` : ""}
        <label class="check" style="margin-top:14px"><input type="checkbox" data-chg="coRound" ${co.roundup ? "checked" : ""}> Round up for the ${esc(S.settings.fridge)}</label></div>
    </div>
    <div><div class="box">
      ${u ? `<div class="who"><div class="badge">${initials(u.name)}</div><div><b>${esc(u.name)}</b><span>${isOwner(u) ? "Owner #" + pad4(u.owner.no) : "Customer"}</span></div></div>` : ""}
      ${lines.map(l => `<div class="line"><span class="nm">${esc(l.p.name)}<small>${esc(vendor(l.p.vid).name)}${l.p.snap ? "" : " · not SNAP"}</small></span>${stepper("cartDec", "cartInc", l.p.id, l.q, l.q >= leftOf(l.p))}<span class="num" style="min-width:58px;text-align:right">${money(priceFor(l.p, u) * l.q)}</span></div>`).join("")}
      <div class="totals"><div><span>Items</span><span class="num">${money(items)}</span></div>${savings}
        ${fee ? `<div><span>Delivery</span><span class="num">${money(fee)}</span></div>` : ""}
        ${ru ? `<div><span>Fridge round-up</span><span class="num">${money(ru)}</span></div>` : ""}
        <div class="grand"><span>Total</span><span class="num">${money(total)}</span></div></div>
      <button class="btn primary block" data-act="placeOrder" style="margin-top:16px" ${open ? "" : "disabled"}>${open ? "Place order" : "Orders open Sunday"}</button>
    </div></div>
  </div>`;
}
ACT.placeOrder = () => {
  if (phase() !== "open") return toast("Orders are closed this week");
  const co = coDefaults();
  let u = me();
  if (!u) {
    const name = val("gName");
    if (!name) { $("#gName").focus(); return toast("Add your name first"); }
    u = newPerson({ name, phone: val("gPhone"), hood: val("gHood") });
    S.carts[u.id] = S.carts.guest || {};
    delete S.carts.guest;
    S.session = u.id;
    CO = Object.assign(co, { for: u.id });
  }
  if (co.get.type === "delivery" && !u.addr) {
    const a = val("gAddr");
    if (!a) { $("#gAddr").focus(); return toast("Add a delivery address"); }
    u.addr = a;
  }
  const c = cart();
  const items = Object.keys(c).map(id => ({ pid: id, qty: Math.min(c[id], leftOf(product(id))) })).filter(i => i.qty > 0);
  if (!items.length) return toast("Those just sold out");
  const o = makeOrder(u.id, items, Object.assign({}, co.get), co.pay, "online");
  if (co.roundup) o.roundup = roundUp(itemsTotal(o) + o.fee);
  S.carts[cartKey()] = {};
  save();
  go("#/me/orders");
  toast("Order #" + o.no + " is in");
};

/* ---------- becoming an owner ---------- */

function pageJoin() {
  const u = me(), n = ownerCount(), g = S.settings.ownerGoal;
  if (isOwner(u)) return `<div class="acct"><div class="box done"><div class="tick">✓</div><h2>You're owner #${pad4(u.owner.no)}</h2><p>One of ${n} so far.</p><a class="btn soft" href="#/me/owner" style="margin-top:14px">See your ownership</a></div></div>`;
  if (u && !has(u, "customer")) return `<div class="acct"><div class="box done"><h2>Owners sign up from the shop side</h2><p>Add owners from People in the back office, or switch to Sam to try it.</p><a class="btn soft" href="#/login" style="margin-top:14px">Switch person</a></div></div>`;
  const opt = (k, title, sub, amt) => `<button class="opt${JOIN === k ? " on" : ""}" data-act="joinPick" data-k="${k}"><div><b>${title}</b><span>${sub}</span></div><span class="amt">${amt}</span></button>`;
  return `<div class="wrap">
    <div><h1>Own a piece of it.</h1>
      <div class="box"><h3>Pick your share</h3>
        <div class="shares">
          ${opt("200", "Pay it all now", "One share, yours for life", "$200")}
          ${opt("plan40", "$40 a year for 5 years", "Same share, spread out", "$40")}
          ${opt("plan20", "$20 a year for 10 years", "Same share, spread further", "$20")}
          ${opt("20", "The $20 share", "Same vote, same prices. Pick it if $200 doesn't fit right now.", "$20")}
        </div>
        ${u ? "" : `<div class="field"><label>Name</label><input id="jName" placeholder="First and last"></div>
        <div class="field"><label>Phone or email</label><input id="jContact" placeholder="So we can reach you"></div>
        <div class="field"><label>Neighborhood</label><input id="jHood" list="hoods" placeholder="Start typing"></div>${hoodList()}`}
        <button class="btn primary block" data-act="join">Become owner #${S.nextOwner}</button>
      </div></div>
    <div><div class="goal"><div class="big">${n.toLocaleString()}</div><div>owners so far</div>
      <div class="bar"><i style="width:${Math.max(2, n / g * 100)}%"></i></div><div class="bar-label"><span>Today</span><span>${g.toLocaleString()} opens the store</span></div>
      <ul><li>One owner, one vote, whatever you paid</li><li>Owner prices on everything, starting today</li><li>A share of the surplus in good years</li><li>A say in where the store goes</li></ul></div></div>
  </div>`;
}
ACT.joinPick = d => { JOIN = d.k; commit(); };
ACT.join = () => {
  let u = me();
  if (!u) {
    const name = val("jName");
    if (!name) { $("#jName").focus(); return toast("Add your name first"); }
    u = newPerson({ name, phone: val("jContact"), hood: val("jHood") });
    S.carts[u.id] = S.carts.guest || {};
    delete S.carts.guest;
    S.session = u.id;
  }
  makeOwner(u, JOIN);
  save();
  go("#/me/owner");
  toast("Welcome, owner #" + pad4(u.owner.no));
};

function pageSignup() {
  return `<div class="wrap"><div><h1>Make an account</h1><div class="box">
    <div class="field"><label>Name</label><input id="sName" placeholder="First and last"></div>
    <div class="fgrid"><div class="field"><label>Phone</label><input id="sPhone" inputmode="tel"></div>
    <div class="field"><label>Neighborhood</label><input id="sHood" list="hoods" placeholder="Start typing"></div></div>${hoodList()}
    <div class="field"><label>Address, for delivery</label><input id="sAddr" placeholder="Optional"></div>
    <label class="check"><input type="checkbox" id="sSnap"> I sometimes pay with SNAP EBT</label>
    <button class="btn primary block" data-act="signup">Make my account</button>
  </div></div><div></div></div>`;
}
ACT.signup = () => {
  const name = val("sName");
  if (!name) { $("#sName").focus(); return toast("Add your name first"); }
  const p = newPerson({ name, phone: val("sPhone"), hood: val("sHood"), addr: val("sAddr"), snap: val("sSnap") });
  S.session = p.id;
  save();
  go("#/shop");
  toast("Welcome, " + name.split(" ")[0]);
};

/* ---------- the customer's account ---------- */

function pageMe(tab) {
  const u = me();
  const tabs = [["box", "My box"], ["orders", "Orders"], ["owner", isOwner(u) ? "Ownership" : "Become an owner"], ["account", "Account"]];
  const body = tab === "orders" ? meOrders(u) : tab === "owner" ? meOwner(u) : tab === "account" ? meAccount(u) : boxEditor(u.id, true);
  return `<div class="acct"><div class="acct-head"><h1>Hi, ${esc(u.name.split(" ")[0])}</h1>${isOwner(u) ? `<span class="pill teal">Owner #${pad4(u.owner.no)}</span>` : ""}</div>
    <div class="tabs">${tabs.map(t => `<a href="#/me/${t[0]}" class="${t[0] === tab ? "on" : ""}">${t[1]}</a>`).join("")}</div>${body}</div>`;
}

function tracker(o) {
  const del = o.get.type === "delivery";
  const steps = ["Placed", "Packed", del ? "On the way" : "Ready", del ? "Delivered" : "Picked up"];
  const at = { placed: 0, packed: 1, out: 2, ready: 2, done: 3 }[o.status];
  return `<div class="tracker">${steps.map((s, i) => `<div class="${i <= at ? "on" : ""}">${s}</div>`).join("")}</div>`;
}
function orderBox(o, editable) {
  return `<div class="box"><h3><span>Order #${o.no}${o.source === "box" ? " · your box" : ""}</span>${statusPill(o)}</h3>
    <p class="sub">${esc(getLabel(o.get))}, ${esc(getWhen(o.get))}</p>
    ${o.items.map(i => { const p = product(i.pid); return `<div class="line"><span class="nm">${esc(p.name)}<small>${esc(vendor(p.vid).name)}</small></span><span class="q">${i.qty} ×</span><span class="num" style="min-width:58px;text-align:right">${money(i.price * i.qty)}</span></div>`; }).join("")}
    <div class="totals"><div class="grand"><span>Total</span><span class="num">${money(orderTotal(o))}</span></div></div>
    ${tracker(o)}
    ${o.status === "done" && o.photo ? `<p class="small muted" style="margin-top:8px">Delivered ${esc(o.doneAt || "")}. Photo from the driver:</p><div class="photo"></div>` : ""}
    ${o.flag ? `<p class="small" style="color:var(--warn);margin-top:8px">${esc(o.flag)}. The driver will come back around.</p>` : ""}
  </div>`;
}
function meOrders(u) {
  const mine = S.orders.filter(o => o.pid === u.id && o.status !== "cancelled").sort((a, b) => b.no - a.no);
  const now = mine.filter(o => o.week === S.week.id), past = mine.filter(o => o.week !== S.week.id);
  if (!mine.length) return `<div class="box done"><h2>No orders yet</h2><p>Your orders and boxes show up here.</p><a class="btn primary" href="#/shop" style="margin-top:14px">Shop this week</a></div>`;
  return `<div class="two"><div>${now.map(o => orderBox(o)).join("") || `<div class="box"><h3>This week</h3><p class="muted">Nothing yet this week.</p><a class="btn soft" href="#/shop" style="margin-top:10px">Shop this week</a></div>`}</div>
    <div><div class="box"><h3>Before</h3>${past.length ? `<table>${past.map(o => `<tr><td>${weekLabel(o.week)}<span class="sub">#${o.no} · ${o.items.length} items</span></td><td class="r num">${money(orderTotal(o))}</td></tr>`).join("")}</table>` : `<p class="muted">Nothing yet.</p>`}</div></div></div>`;
}
function meOwner(u) {
  if (!isOwner(u)) return `<div class="box done"><h2>Own a piece of it</h2><p>Owners vote, pay less on everything, and share the surplus in good years.</p><a class="btn primary" href="#/join" style="margin-top:14px">Become an owner</a></div>`;
  const o = u.owner, n = ownerCount(), g = S.settings.ownerGoal;
  const yr = String(dt(S.week.id).getFullYear());
  const saved = S.orders.filter(x => x.pid === u.id && x.status !== "cancelled" && x.week.startsWith(yr)).reduce((a, x) => a + regTotal(x) - itemsTotal(x), 0);
  const plan = o.share.startsWith("plan");
  return `<div class="two"><div>
    <div class="box"><h3>Your share</h3>
      <div class="who"><div class="badge">${initials(u.name)}</div><div><b>Owner #${pad4(o.no)}</b><span>Since ${md(o.joined)}, ${o.joined.slice(0, 4)}</span></div></div>
      <div class="mini"><div class="it"><span>Share</span><b>${SHARES[o.share]}</b></div>
      <div class="it"><span>Paid in</span><b class="num">${money0(o.paid)}${plan ? " of $200" : ""}</b></div>
      <div class="it"><span>Saved as an owner this year</span><b class="num" style="color:var(--ok)">${money(saved)}</b></div></div>
      ${plan ? `<div class="bar light" style="margin-top:14px"><i style="width:${o.paid / 2}%"></i></div>` : ""}
    </div></div>
    <div><div class="goal"><div class="big">${n.toLocaleString()}</div><div>owners so far</div><div class="bar"><i style="width:${Math.max(2, n / g * 100)}%"></i></div><div class="bar-label"><span>Today</span><span>${g.toLocaleString()} opens the store</span></div></div></div></div>`;
}
function meAccount(u) {
  const f = (k, label, v, extra) => `<div class="field"><label>${label}</label><input value="${esc(v)}" data-chg="acct" data-person="${u.id}" data-f="${k}" ${extra || ""}></div>`;
  return `<div class="two"><div class="box"><h3>Your details</h3>
      ${f("name", "Name", u.name)}
      <div class="fgrid">${f("phone", "Phone", u.phone, 'inputmode="tel"')}${f("hood", "Neighborhood", u.hood, 'list="hoods"')}</div>${hoodList()}
      ${f("addr", "Delivery address", u.addr)}
      ${f("note", "Note for the driver", u.note, 'placeholder="Side door, dog, gate code"')}
      <label class="check"><input type="checkbox" data-chg="acctSnap" data-person="${u.id}" ${u.pay && u.pay.snap ? "checked" : ""}> I pay with SNAP EBT</label>
    </div>
    <div><div class="box"><h3>Card on file</h3><p>${esc(u.pay && u.pay.card || "None yet")}</p></div>
    <button class="btn" data-act="signOut">Sign out</button></div></div>`;
}
ACT.acct = (d, el) => { const p = person(d.person); p[d.f] = el.value.trim(); save(); toast("Saved"); };
ACT.acctSnap = (d, el) => { const p = person(d.person); p.pay = p.pay || {}; p.pay.snap = el.checked; commit(); };

/* ---------- the box ----------
   "This week's box" edits this week's order. "Your usual box" edits what future weeks start from. */

function boxEditor(pid, mine) {
  const p = person(pid), b = p.box;
  if (!b) return boxSetup(pid, mine);
  const open = phase() === "open", o = boxOrder(pid), skipped = (b.skips || []).includes(S.week.id);
  let week;
  if (!b.active) week = `<div class="box"><h3>Paused</h3><p class="muted">No boxes until it's turned back on.</p><button class="btn primary" style="margin-top:12px" data-act="boxResume" data-person="${pid}">Turn the box back on</button></div>`;
  else if (skipped) week = `<div class="box"><h3>This week</h3><p class="muted">Skipping the ${weekLabel(S.week.id).toLowerCase()}.</p>${open ? `<button class="btn soft" style="margin-top:12px" data-act="boxUnskip" data-person="${pid}">Get it after all</button>` : ""}</div>`;
  else if (o) week = weekBox(o, open, pid);
  else week = `<div class="box"><h3>This week</h3><p class="muted">${b.cadence === "biweekly" ? "Off week. The next box comes the " + weekLabel(addDays(S.week.id, 7)).toLowerCase() + "." : "No box this week."}</p></div>`;
  const usual = b.items.map(i => { const pr = product(i.pid); return pr ? `<div class="line"><span class="nm">${esc(pr.name)}<small>${esc(pr.unit)} · ${esc(vendor(pr.vid).name)}</small></span>${stepper("ubDec", "ubInc", pr.id, i.qty, false, `data-person="${pid}"`)}</div>` : ""; }).join("");
  return `<div class="two"><div>${week}</div><div>
    <div class="box"><h3>${mine ? "Your usual box" : "Usual box"}</h3>
      <p class="sub">${b.cadence === "biweekly" ? "Every other week" : "Every week"} · ${esc(getLabel(b.get))}</p>
      <details class="more"><summary>Change the usual box</summary>
        ${usual || `<p class="muted">Nothing in it yet.</p>`}
        <button class="btn quiet" data-act="pickAdd" data-mode="usual" data-person="${pid}">+ Add to the usual box</button>
        <div class="field" style="margin-top:10px"><label>How often</label><select data-chg="boxCad" data-person="${pid}"><option value="weekly" ${b.cadence === "weekly" ? "selected" : ""}>Every week</option><option value="biweekly" ${b.cadence === "biweekly" ? "selected" : ""}>Every other week</option></select></div>
        <div class="field"><label>How it gets there</label><select data-chg="boxGet" data-person="${pid}">${getOptions(getKey(b.get)).map(x => `<option value="${x.key}" ${x.on ? "selected" : ""}>${esc(x.label)}, ${esc(x.sub)}</option>`).join("")}</select></div>
        ${b.active ? `<button class="btn quiet danger" data-act="boxPause" data-person="${pid}">Pause the box</button>` : ""}
      </details>
    </div></div></div>`;
}
function weekBox(o, open, pid) {
  const lines = o.items.map(i => {
    const p = product(i.pid);
    const ctl = open ? stepper("wbDec", "wbInc", p.id, i.qty, leftOf(p) <= 0, `data-oid="${o.id}"`) : `<span class="q">${i.qty} ×</span>`;
    return `<div class="line"><span class="nm">${esc(p.name)}<small>${esc(p.unit)} · ${esc(vendor(p.vid).name)}</small></span>${ctl}<span class="num" style="min-width:58px;text-align:right">${money(i.price * i.qty)}</span></div>`;
  }).join("");
  return `<div class="box"><h3><span>This week's box</span>${statusPill(o)}</h3>
    <p class="sub">${esc(getLabel(o.get))}, ${esc(getWhen(o.get))}${open ? ". Change it until " + esc(S.settings.closes) + "." : ""}</p>
    ${lines || `<p class="muted">Empty this week.</p>`}
    <div class="totals"><div class="grand"><span>Total</span><span class="num">${money(orderTotal(o))}</span></div></div>
    ${open ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn soft" data-act="pickAdd" data-mode="week" data-oid="${o.id}">Add something</button><button class="btn quiet" data-act="boxSkip" data-person="${pid}">Skip this week</button></div>` : tracker(o)}
  </div>`;
}
function boxSetup(pid, mine) {
  const nb = NEWBOX[pid] || (NEWBOX[pid] = { cad: "weekly", get: "delivery", items: {} });
  const prods = S.products.filter(p => p.active && vendor(p.vid));
  const picked = Object.values(nb.items).reduce((a, b) => a + b, 0);
  return `<div class="two"><div class="box"><h3>${mine ? "Get a box on a schedule" : "Set up a box"}</h3>
      <p class="sub">The same basket every week or every other week. Change any week's box until ${esc(S.settings.closes)}.</p>
      <div class="field"><label>How often</label></div>
      <div class="opts">${optBtn("nbCad", "weekly", "Every week", "", nb.cad === "weekly", `data-person="${pid}"`)}${optBtn("nbCad", "biweekly", "Every other week", "", nb.cad === "biweekly", `data-person="${pid}"`)}</div>
      <div class="field" style="margin-top:14px"><label>How it gets there</label></div>
      <div class="opts">${getOptions(nb.get).map(x => optBtn("nbGet", x.key, x.label, x.sub, x.on, `data-person="${pid}"`)).join("")}</div>
      ${nb.get === "delivery" && !person(pid).addr ? `<div class="field" style="margin-top:12px"><label>Delivery address</label><input id="nbAddr" placeholder="Street address"></div>` : ""}
      <button class="btn primary block" style="margin-top:16px" data-act="boxStart" data-person="${pid}" ${picked ? "" : "disabled"}>${picked ? "Start the box" : "Pick what goes in it"}</button>
    </div>
    <div class="box"><h3>What goes in it</h3>
      ${prods.map(p => `<div class="line"><span class="nm">${esc(p.name)}<small>${esc(p.unit)} · ${money(priceFor(p, person(pid)))}</small></span>${stepper("nbDec", "nbInc", p.id, nb.items[p.id] || 0, false, `data-person="${pid}"`)}</div>`).join("")}
    </div></div>`;
}

ACT.nbCad = d => { NEWBOX[d.person].cad = d.k; commit(); };
ACT.nbGet = d => { NEWBOX[d.person].get = d.k; commit(); };
ACT.nbInc = d => { const it = NEWBOX[d.person].items; it[d.id] = (it[d.id] || 0) + 1; commit(); };
ACT.nbDec = d => { const it = NEWBOX[d.person].items; it[d.id] = Math.max(0, (it[d.id] || 0) - 1); commit(); };
ACT.boxStart = d => {
  const p = person(d.person), nb = NEWBOX[d.person];
  if (nb.get === "delivery" && !p.addr) { const a = val("nbAddr"); if (!a) { $("#nbAddr").focus(); return toast("Add a delivery address"); } p.addr = a; }
  p.box = { active: true, cadence: nb.cad, get: keyToGet(nb.get), items: Object.keys(nb.items).filter(k => nb.items[k] > 0).map(k => ({ pid: k, qty: nb.items[k] })), start: S.week.id, skips: [] };
  delete NEWBOX[d.person];
  if (phase() === "open") makeBoxOrder(p);
  commit();
  toast(phase() === "open" ? "Box started. The first one comes this week." : "Box started. The first one comes next week.");
};
ACT.wbInc = d => { const o = order(d.oid), p = product(d.id); if (leftOf(p) <= 0) return toast("That's all we have this week"); const it = o.items.find(i => i.pid === d.id); setItem(o, d.id, (it ? it.qty : 0) + 1); commit(); };
ACT.wbDec = d => { const o = order(d.oid), it = o.items.find(i => i.pid === d.id); setItem(o, d.id, (it ? it.qty : 0) - 1); commit(); };
ACT.ubInc = d => { const b = person(d.person).box, it = b.items.find(i => i.pid === d.id); if (it) it.qty++; else b.items.push({ pid: d.id, qty: 1 }); commit(); };
ACT.ubDec = d => { const b = person(d.person).box, it = b.items.find(i => i.pid === d.id); if (!it) return; it.qty--; if (it.qty <= 0) b.items = b.items.filter(i => i !== it); commit(); };
ACT.boxSkip = d => {
  const p = person(d.person), o = boxOrder(p.id);
  p.box.skips = (p.box.skips || []).concat(S.week.id);
  if (o) o.status = "cancelled";
  commit();
  toast("Skipping this week");
};
ACT.boxUnskip = d => {
  const p = person(d.person);
  p.box.skips = (p.box.skips || []).filter(w => w !== S.week.id);
  if (boxDue(p, S.week.id) && !boxOrder(p.id)) makeBoxOrder(p);
  commit();
};
ACT.boxPause = d => { const p = person(d.person), o = boxOrder(p.id); p.box.active = false; if (o && phase() === "open") o.status = "cancelled"; commit(); toast("Box paused"); };
ACT.boxResume = d => { const p = person(d.person); p.box.active = true; if (phase() === "open" && boxDue(p, S.week.id) && !boxOrder(p.id)) makeBoxOrder(p); commit(); };
ACT.boxCad = (d, el) => { person(d.person).box.cadence = el.value; commit(); };
ACT.boxGet = (d, el) => {
  const p = person(d.person), g = keyToGet(el.value);
  p.box.get = g;
  const o = boxOrder(p.id);
  if (o && phase() === "open") { o.get = Object.assign({}, g); o.fee = g.type === "delivery" ? S.settings.deliveryFee : 0; }
  commit();
};

/* Picker modal for adding to this week's box or the usual box */
ACT.pickAdd = d => {
  const who = d.oid ? person(order(d.oid).pid) : person(d.person);
  const prods = S.products.filter(p => d.mode === "week" ? inShop(p) && leftOf(p) > 0 : p.active);
  const attr = d.mode === "week" ? `data-oid="${d.oid}"` : `data-person="${d.person}"`;
  openModal(`<h2>Add something</h2>${prods.map(p => `<div class="line"><span class="nm">${esc(p.name)}<small>${esc(p.unit)} · ${esc(vendor(p.vid).name)} · ${money(priceFor(p, who))}</small></span><button class="btn soft small" data-act="pickOne" data-mode="${d.mode}" data-id="${p.id}" ${attr}>Add</button></div>`).join("")}
    <div class="acts"><button class="btn" data-act="closeModal">Done</button></div>`);
};
ACT.pickOne = (d, el) => {
  if (d.mode === "week") { const o = order(d.oid), it = o.items.find(i => i.pid === d.id); setItem(o, d.id, (it ? it.qty : 0) + 1); }
  else { const b = person(d.person).box, it = b.items.find(i => i.pid === d.id); if (it) it.qty++; else b.items.push({ pid: d.id, qty: 1 }); }
  save();
  el.textContent = "Added";
  el.disabled = true;
  render(true);
};
