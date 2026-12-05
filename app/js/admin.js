/* Back office for the co-op team */

let ORDF = "all";
let PEOPLEF = "all";
let PEOPLE_ALL = false;

const ANAV = [
  { k: "today", label: "Today", href: "#/admin/today", icon: "today" },
  { k: "orders", label: "Orders", href: "#/admin/orders", icon: "orders" },
  { k: "vendors", label: "Vendors", href: "#/admin/vendors", icon: "vendors" },
  { k: "people", label: "People", href: "#/admin/people", icon: "people" },
  { k: "delivery", label: "Delivery", href: "#/admin/delivery", icon: "truck" },
  { k: "money", label: "Money", href: "#/admin/money", icon: "money" },
  { k: "storage", label: "Storage", href: "#/admin/storage", icon: "storage" },
  { k: "register", label: "Register", href: "#/admin/register", icon: "register", sep: true },
  { k: "settings", label: "Settings", href: "#/admin/settings", icon: "settings" },
  { k: "site", label: "The website", href: "#/shop", icon: "shop" }
];

function adminRoute(tab, c, d) {
  if (tab === "register") return registerPage();
  let body;
  switch (tab) {
    case "orders": body = c ? aOrder(c) : aOrders(); break;
    case "vendors": body = c ? aVendor(c, d || "week") : aVendors(); break;
    case "people": body = c ? aPerson(c) : aPeople(); break;
    case "delivery": body = aDelivery(); break;
    case "money": body = aMoney(); break;
    case "storage": body = aStorage(); break;
    case "settings": body = aSettings(); break;
    case "more": body = morePage(ANAV); break;
    default: tab = "today"; body = aToday();
  }
  return shell({ org: "Chatt Co-op", sub: "Back office", nav: ANAV, active: tab, body, base: "#/admin" });
}
ACT.goto = d => go(d.h);
ACT.filterRows = (d, el) => {
  const q = el.value.trim().toLowerCase();
  $$(d.target + " tr[data-s]").forEach(tr => { tr.style.display = !q || tr.dataset.s.includes(q) ? "" : "none"; });
};

/* ---------- today ---------- */

function aToday() {
  const ph = phase(), st = S.settings, os = weekOrders(), sum = weekSummary();
  const notPosted = S.vendors.filter(v => !v.posted);
  const boxes = os.filter(o => o.source === "box").length;
  const units = os.filter(o => o.source !== "register").reduce((a, o) => a + o.items.reduce((b, i) => b + i.qty, 0), 0);
  const noDriver = S.routes.filter(r => r.week === S.week.id && !r.driver);
  let card;
  if (ph === "open") card = nextCard("Orders close " + esc(st.closes), `${os.length} orders so far, ${money0(sum.sales)}`, notPosted.length ? `${notPosted.length} vendor${notPosted.length > 1 ? "s haven't" : " hasn't"} posted yet.` : "Every vendor has posted.", notPosted.length ? `<a class="btn primary" href="#/admin/vendors/${notPosted[0].id}/week">Post for ${esc(notPosted[0].name)}</a>` : `<button class="btn soft" data-act="advance">Close orders now</button>`);
  else if (ph === "closed") card = nextCard("Friday drop-off", `${units} items for ${os.length} orders`, noDriver.length ? `${noDriver.length} route${noDriver.length > 1 ? "s need" : " needs"} a driver.` : "Every route has a driver.", noDriver.length ? `<a class="btn primary" href="#/admin/delivery">Find a driver</a>` : `<a class="btn primary" href="#/admin/orders?view=pick">Pick lists</a>`);
  else if (ph === "delivering") {
    const out = os.filter(o => o.status === "out").length, ready = os.filter(o => o.status === "ready").length;
    card = nextCard("Delivery day", `${out} deliveries out, ${ready} pickups waiting`, "", `<a class="btn primary" href="#/admin/delivery">Open delivery</a>`);
  } else {
    const due = S.payouts.filter(p => p.week === S.week.id && p.status === "due");
    card = due.length
      ? nextCard("Payday", `Pay ${due.length} vendors ${money(due.reduce((a, p) => a + p.payout, 0))}`, "", `<button class="btn primary" data-act="payAll">Send payouts</button>`)
      : nextCard("All paid", "Next week opens Sunday", "", `<button class="btn primary" data-act="advance">Open next week</button>`);
  }
  const n = ownerCount(), g = st.ownerGoal;
  return ptitle("Today", weekLabel(S.week.id) + " · " + phaseInfo().label) + card + `<div class="cards3">
    <a class="panel link" href="#/admin/orders"><h3>Orders</h3><div class="big num">${os.length}</div><span class="muted small">${money0(sum.sales)} · ${boxes} boxes</span></a>
    <a class="panel link" href="#/admin/vendors"><h3>Vendors</h3><div class="big num">${S.vendors.length - notPosted.length} of ${S.vendors.length}</div><span class="muted small">posted this week</span></a>
    <a class="panel link" href="#/admin/people"><h3>Owners</h3><div class="big num">${n}</div><div class="bar light" style="margin-top:6px"><i style="width:${Math.max(2, n / g * 100)}%"></i></div><span class="muted small">${g.toLocaleString()} opens the store</span></a>
  </div>`;
}

/* ---------- orders ---------- */

function aOrders() {
  const view = parse().q.get("view") || "list";
  const tabs = `<div class="tabs"><a href="#/admin/orders" class="${view === "list" ? "on" : ""}">Orders</a><a href="#/admin/orders?view=pick" class="${view === "pick" ? "on" : ""}">What vendors bring</a><a href="#/admin/orders?view=pack" class="${view === "pack" ? "on" : ""}">Packing</a></div>`;
  const head = ptitle("Orders", weekLabel(S.week.id));
  if (view === "pick") return head + tabs + aPick();
  if (view === "pack") return head + tabs + aPack();
  const filters = [["all", "All"], ["delivery", "Delivery"]].concat(S.settings.spots.map(s => ["spot:" + s.id, s.name]), [["box", "Boxes"], ["register", "Register"]]);
  const match = o => ORDF === "all" || (ORDF === "delivery" && o.get.type === "delivery") || (ORDF.startsWith("spot:") && o.get.spot === ORDF.slice(5)) || (ORDF === "box" && o.source === "box") || (ORDF === "register" && o.source === "register");
  const os = weekOrders().filter(match).sort((a, b) => b.no - a.no);
  return head + tabs + `<div class="toolbar"><input placeholder="Search by name or number" data-inp="filterRows" data-target="#otable"><div class="chips">${filters.map(f => `<button class="chip${ORDF === f[0] ? " on" : ""}" data-act="ordF" data-k="${f[0]}">${esc(f[1])}</button>`).join("")}</div></div>
    <div class="panel tscroll"><table id="otable"><thead><tr><th>#</th><th>Who</th><th class="hide-sm">How</th><th class="r">Total</th><th class="r">Status</th></tr></thead><tbody>
    ${os.map(o => `<tr class="go" data-act="goto" data-h="#/admin/orders/${o.id}" data-s="${esc((nameOf(o.pid) + " " + o.no).toLowerCase())}"><td class="num">${o.no}</td><td><b>${esc(nameOf(o.pid))}</b><span class="sub">${o.items.reduce((a, i) => a + i.qty, 0)} items${o.source === "box" ? " · box" : ""}</span></td><td class="hide-sm">${esc(getLabel(o.get))}</td><td class="r num">${money(orderTotal(o))}</td><td class="r">${statusPill(o)}</td></tr>`).join("") || `<tr><td colspan="5" class="empty">No orders here.</td></tr>`}
    </tbody></table></div>`;
}
ACT.ordF = d => { ORDF = d.k; commit(); };
function aPick() {
  return S.vendors.map(v => {
    const rows = S.products.filter(p => p.vid === v.id).map(p => ({ p, n: soldOf(p.id) })).filter(x => x.n > 0);
    if (!rows.length) return "";
    return `<div class="panel"><h3><span>${esc(v.name)}</span><span class="pill">${esc(v.dropoff)}</span></h3><div class="mini">${rows.map(x => `<div class="it"><span>${esc(x.p.name)} <span class="muted small">${esc(x.p.unit)}</span></span><b class="num">${x.n}</b></div>`).join("")}</div></div>`;
  }).join("") || `<div class="empty">Nothing sold yet.</div>`;
}
function aPack() {
  const os = weekOrders().filter(o => o.source !== "register").sort((a, b) => getLabel(a.get).localeCompare(getLabel(b.get)) || a.no - b.no);
  const can = phase() === "closed";
  return (can ? "" : `<p class="muted" style="margin-bottom:12px">Packing happens Thursday, after orders close.</p>`) + `<div class="panel tscroll"><table><thead><tr><th>Packed</th><th>Order</th><th>What goes in the bag</th><th class="hide-sm">Going to</th></tr></thead><tbody>
    ${os.map(o => `<tr><td><label class="check" style="margin:0"><input type="checkbox" data-chg="packOrder" data-oid="${o.id}" ${o.status !== "placed" ? "checked" : ""} ${can ? "" : "disabled"}></label></td>
      <td><b>#${o.no}</b><span class="sub">${esc(nameOf(o.pid))}</span></td>
      <td class="small">${o.items.map(i => { const p = product(i.pid); return `${i.qty} ${esc(p.name.toLowerCase())}${isCold(p) ? " ❄" : ""}`; }).join(", ")}</td>
      <td class="hide-sm">${esc(getLabel(o.get))}</td></tr>`).join("")}</tbody></table></div>`;
}
ACT.packOrder = (d, el) => { order(d.oid).status = el.checked ? "packed" : "placed"; commit(); };

function aOrder(id) {
  const o = order(id);
  if (!o) return `<a class="back" href="#/admin/orders">‹ Orders</a><div class="empty">No such order.</div>`;
  const who = person(o.pid), edit = ["placed", "packed"].includes(o.status) && o.source !== "register";
  const nextBtn = {
    placed: ["packed", "Mark packed"],
    packed: o.get.type === "delivery" ? ["out", "Send out for delivery"] : ["ready", "Ready for pickup"],
    out: ["done", "Mark delivered"], ready: ["done", "Mark picked up"]
  }[o.status];
  return `<a class="back" href="#/admin/orders">‹ Orders</a>` + ptitle("Order #" + o.no + " " + statusPill(o), weekLabel(o.week) + " · " + (o.source === "box" ? "Box" : o.source === "register" ? "Register" : "Online"),
    (nextBtn ? `<button class="btn primary" data-act="setStatus" data-oid="${o.id}" data-k="${nextBtn[0]}">${nextBtn[1]}</button>` : "") + (o.status !== "done" && o.status !== "cancelled" ? `<button class="btn quiet danger" data-act="setStatus" data-oid="${o.id}" data-k="cancelled">Cancel order</button>` : "")) +
    `<div class="two"><div class="panel"><h3>Items</h3>
      ${o.items.map(i => { const p = product(i.pid); return `<div class="line"><span class="nm">${esc(p.name)}<small>${esc(vendor(p.vid).name)}</small></span>${edit ? stepper("aoDec", "aoInc", p.id, i.qty, false, `data-oid="${o.id}"`) : `<span class="q">${i.qty} ×</span>`}<span class="num" style="min-width:58px;text-align:right">${money(i.price * i.qty)}</span></div>`; }).join("")}
      <div class="totals"><div><span>Items</span><span class="num">${money(itemsTotal(o))}</span></div>${o.fee ? `<div><span>Delivery</span><span class="num">${money(o.fee)}</span></div>` : ""}${o.roundup ? `<div><span>Fridge round-up</span><span class="num">${money(o.roundup)}</span></div>` : ""}
      <div class="grand"><span>Total</span><span class="num">${money(orderTotal(o))}</span></div></div></div>
    <div><div class="panel"><h3>Who ${who ? `<a href="#/admin/people/${who.id}">Open</a>` : ""}</h3>
      <div class="who"><div class="badge">${initials(nameOf(o.pid))}</div><div><b>${esc(nameOf(o.pid))}</b><span>${who && who.owner ? "Owner #" + pad4(who.owner.no) : "Customer"}${who && who.phone ? " · " + esc(who.phone) : ""}</span></div></div>
      <div class="mini"><div class="it"><span>Getting it</span><b>${esc(getLabel(o.get))}</b></div>${o.get.type === "delivery" && who ? `<div class="it"><span>Address</span><b>${esc(who.addr)}</b></div>` : ""}
      <div class="it"><span>Paying</span><b>${o.pay === "snap" ? "SNAP " + money(snapPart(o)) + " + card" : o.pay === "cash" ? "Cash" : "Card"}</b></div></div></div></div></div>`;
}
ACT.setStatus = d => { const o = order(d.oid); o.status = d.k; if (d.k === "done") o.doneAt = clock(); commit(); toast("Order #" + o.no + ": " + (STATUS[d.k] || [""])[0].toLowerCase()); };
ACT.aoInc = d => { const o = order(d.oid), it = o.items.find(i => i.pid === d.id); setItem(o, d.id, it.qty + 1); commit(); };
ACT.aoDec = d => { const o = order(d.oid), it = o.items.find(i => i.pid === d.id); setItem(o, d.id, it.qty - 1); commit(); };

/* ---------- vendors ---------- */

function aVendors() {
  return ptitle("Vendors", S.vendors.length + " farms and makers", `<button class="btn primary" data-act="vendorNew">Add a vendor</button>`) + `<div class="panel tscroll"><table><thead><tr><th>Vendor</th><th class="hide-sm">Talks by</th><th>This week</th><th class="r">Sold</th></tr></thead><tbody>
    ${S.vendors.map(v => `<tr class="go" data-act="goto" data-h="#/admin/vendors/${v.id}/week"><td><div class="namecell"><span class="prow-icon" style="background:${v.color}"><span style="background:#fff;border-radius:50%;width:24px;height:24px;display:grid;place-items:center">${ico(v.icon)}</span></span><div><b>${esc(v.name)}</b><span class="sub">${esc(v.contact)} · ${esc(v.place)}</span></div></div></td>
      <td class="hide-sm"><span class="pill ${v.talksBy === "text" ? "carrot" : "teal"}">${v.talksBy === "text" ? "Text" : "Logs in"}</span></td>
      <td>${v.posted ? '<span class="pill ok">Posted</span>' : '<span class="pill warn">Not posted</span>'}</td>
      <td class="r num">${money(vendorSold(v.id))}</td></tr>`).join("")}</tbody></table></div>`;
}
ACT.vendorNew = () => openModal(`<h2>Add a vendor</h2>
  <div class="field"><label>Farm or business name</label><input id="nvName"></div>
  <div class="fgrid"><div class="field"><label>Contact's first name</label><input id="nvContact"></div><div class="field"><label>Cell phone</label><input id="nvPhone" inputmode="tel"></div></div>
  <div class="field"><label>Where they are</label><input id="nvPlace" placeholder="County or town"></div>
  <label class="check"><input type="checkbox" id="nvLogin" checked> Give them a login</label>
  <div class="acts"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="vendorAdd">Add vendor</button></div>`);
ACT.vendorAdd = () => {
  const name = val("nvName");
  if (!name) { $("#nvName").focus(); return toast("Add a name"); }
  const v = { id: uid("v"), name, contact: val("nvContact") || name, place: val("nvPlace"), icon: "greens", color: COLORS[S.vendors.length % COLORS.length], talksBy: val("nvLogin") ? "login" : "text", dropoff: "8:00", phone: val("nvPhone"), email: "", posted: false, repeat: false, story: "" };
  S.vendors.push(v);
  if (val("nvLogin")) S.people.push({ id: uid("p"), name: v.contact, roles: ["vendor"], vid: v.id, phone: v.phone, hood: "", addr: "", note: "", demo: v.name });
  closeModal();
  save();
  go("#/admin/vendors/" + v.id + "/products");
  toast(name + " added");
};
function aVendor(vid, tab) {
  const v = vendor(vid);
  if (!v) return `<a class="back" href="#/admin/vendors">‹ Vendors</a><div class="empty">No such vendor.</div>`;
  const login = S.people.find(p => p.vid === v.id);
  const tabs = [["week", "This week"], ["products", "Products"], ["page", "Page"], ["money", "Money"], ["settings", "Settings"]];
  return `<a class="back" href="#/admin/vendors">‹ Vendors</a>
    <div class="ptitle"><div class="namecell"><span class="prow-icon" style="background:${v.color};width:48px;height:48px;border-radius:14px"><span style="background:#fff;border-radius:50%;width:34px;height:34px;display:grid;place-items:center">${ico(v.icon)}</span></span><div><h1>${esc(v.name)}</h1><p class="muted">${esc(v.contact)} · ${esc(v.phone)} · ${v.talksBy === "text" ? "Prefers texts" : "Logs in"}</p></div></div>
    <div class="acts"><button class="btn soft" data-act="textVendor" data-vid="${v.id}">Text ${esc(v.contact)}</button>${login ? `<button class="btn quiet" data-act="signIn" data-id="${login.id}">Sign in as ${esc(v.contact)}</button>` : ""}</div></div>
    <div class="tabs">${tabs.map(t => `<a href="#/admin/vendors/${v.id}/${t[0]}" class="${t[0] === tab ? "on" : ""}">${t[1]}</a>`).join("")}</div>` + vendorBody(v, tab, "#/admin/vendors/" + v.id, true);
}
ACT.textVendor = d => { const v = vendor(d.vid); toast("Texted " + v.contact + ": What can you bring Friday?"); };

/* ---------- people ---------- */

function aPeople() {
  const all = S.people.filter(p => !has(p, "admin"));
  const groups = [["all", "Everyone", all], ["owners", "Owners", all.filter(p => p.owner)], ["customers", "Not owners yet", all.filter(p => has(p, "customer") && !p.owner)], ["boxes", "Boxes", all.filter(p => p.box && p.box.active)], ["drivers", "Drivers", all.filter(p => has(p, "driver"))], ["vendors", "Vendors", all.filter(p => has(p, "vendor"))]];
  const g = groups.find(x => x[0] === PEOPLEF) || groups[0];
  const list = g[2].slice().sort((a, b) => (b.owner ? b.owner.no : 0) - (a.owner ? a.owner.no : 0) || a.name.localeCompare(b.name));
  const shown = PEOPLE_ALL ? list : list.slice(0, 60);
  const tags = p => [p.owner ? `<span class="pill teal">#${pad4(p.owner.no)}</span>` : "", p.box && p.box.active ? `<span class="pill">${p.box.cadence === "biweekly" ? "Box, every other week" : "Box, weekly"}</span>` : "", has(p, "driver") ? '<span class="pill carrot">Driver</span>' : "", has(p, "vendor") ? `<span class="pill">${esc((vendor(p.vid) || {}).name || "Vendor")}</span>` : ""].join(" ");
  return ptitle("People", `${ownerCount()} owners · ${money0(ownerEquity())} in owner equity`, `<button class="btn primary" data-act="personNew">Add a person</button>`) +
    `<div class="toolbar"><input placeholder="Search by name, number or neighborhood" data-inp="filterRows" data-target="#ptable"><div class="chips">${groups.map(x => `<button class="chip${x[0] === g[0] ? " on" : ""}" data-act="peopleF" data-k="${x[0]}">${x[1]} <span class="muted">${x[2].length}</span></button>`).join("")}</div></div>
    <div class="panel tscroll"><table id="ptable"><thead><tr><th>Name</th><th class="hide-sm">Neighborhood</th><th></th></tr></thead><tbody>
    ${shown.map(p => `<tr class="go" data-act="goto" data-h="#/admin/people/${p.id}" data-s="${esc((p.name + " " + (p.hood || "") + " " + (p.owner ? pad4(p.owner.no) : "")).toLowerCase())}"><td><b>${esc(p.name)}</b><span class="sub">${esc(p.phone || "")}</span></td><td class="hide-sm">${esc(p.hood || "")}</td><td class="r">${tags(p)}</td></tr>`).join("")}
    </tbody></table>${!PEOPLE_ALL && list.length > 60 ? `<button class="btn quiet" data-act="peopleAll">Show all ${list.length}</button>` : ""}</div>`;
}
ACT.peopleF = d => { PEOPLEF = d.k; PEOPLE_ALL = false; commit(); };
ACT.peopleAll = () => { PEOPLE_ALL = true; commit(); };
ACT.personNew = () => openModal(`<h2>Add a person</h2>
  <div class="field"><label>Name</label><input id="npName" placeholder="First and last"></div>
  <div class="fgrid"><div class="field"><label>Phone</label><input id="npPhone" inputmode="tel"></div><div class="field"><label>Neighborhood</label><input id="npHood" list="hoods" placeholder="Start typing"></div></div>${hoodList()}
  <div class="field"><label>Address</label><input id="npAddr" placeholder="For delivery"></div>
  <div class="field"><label>Owner share</label><select id="npShare"><option value="">Not an owner yet</option>${Object.keys(SHARES).map(k => `<option value="${k}">${SHARES[k]}</option>`).join("")}</select></div>
  <label class="check"><input type="checkbox" id="npDriver"> Drives for the co-op</label>
  <div class="acts"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="personAdd">Add</button></div>`);
ACT.personAdd = () => {
  const name = val("npName");
  if (!name) { $("#npName").focus(); return toast("Add a name"); }
  const p = newPerson({ name, phone: val("npPhone"), hood: val("npHood"), addr: val("npAddr") });
  if (val("npShare")) makeOwner(p, val("npShare"));
  if (val("npDriver")) { p.roles.push("driver"); p.driver = { area: areaOf(p.hood), weeks: [] }; }
  closeModal();
  save();
  go("#/admin/people/" + p.id);
  toast(name + " added" + (p.owner ? " as owner #" + pad4(p.owner.no) : ""));
};

function aPerson(id) {
  const p = person(id);
  if (!p) return `<a class="back" href="#/admin/people">‹ People</a><div class="empty">No such person.</div>`;
  const f = (k, label, extra) => `<div class="field"><label>${label}</label><input value="${esc(p[k] || "")}" data-chg="acct" data-person="${p.id}" data-f="${k}" ${extra || ""}></div>`;
  const os = S.orders.filter(o => o.pid === p.id && o.status !== "cancelled").sort((a, b) => b.no - a.no);
  const own = p.owner
    ? `<div class="mini"><div class="it"><span>Owner</span><b>#${pad4(p.owner.no)}</b></div><div class="it"><span>Share</span><b>${SHARES[p.owner.share]}</b></div><div class="it"><span>Paid in</span><b class="num">${money0(p.owner.paid)}${p.owner.share.startsWith("plan") ? " of $200" : ""}</b></div><div class="it"><span>Since</span><b>${md(p.owner.joined)}, ${p.owner.joined.slice(0, 4)}</b></div></div>
       ${p.owner.share.startsWith("plan") && p.owner.paid < 200 ? `<button class="btn soft" style="margin-top:12px" data-act="ownerPay" data-person="${p.id}">Record a ${p.owner.share === "plan40" ? "$40" : "$20"} payment</button>` : ""}`
    : `<div class="field"><label>Make them an owner</label><select id="mkShare">${Object.keys(SHARES).map(k => `<option value="${k}">${SHARES[k]}</option>`).join("")}</select></div><button class="btn soft" data-act="ownerMake" data-person="${p.id}">Make owner #${S.nextOwner}</button>`;
  const drv = has(p, "driver")
    ? `<div class="mini weeks">${driveWeeks().map(w => `<label class="it"><span>Friday, ${md(fridayOf(w))}</span><input type="checkbox" data-chg="driveWeek" data-person="${p.id}" data-w="${w}" ${p.driver.weeks.includes(w) ? "checked" : ""} style="width:18px;height:18px;accent-color:var(--teal)"></label>`).join("")}</div>`
    : `<button class="btn soft" data-act="driverMake" data-person="${p.id}">Make them a driver</button>`;
  return `<a class="back" href="#/admin/people">‹ People</a>` + ptitle(esc(p.name), [p.owner ? "Owner #" + pad4(p.owner.no) : "", p.hood].filter(Boolean).join(" · "), has(p, "customer") || has(p, "driver") || has(p, "vendor") ? `<button class="btn quiet" data-act="signIn" data-id="${p.id}">Sign in as ${esc(p.name.split(" ")[0])}</button>` : "") +
    `<div class="two"><div class="panel"><h3>Details</h3>${f("name", "Name")}<div class="fgrid">${f("phone", "Phone", 'inputmode="tel"')}${f("hood", "Neighborhood", 'list="hoods"')}</div>${hoodList()}${f("addr", "Address")}${f("note", "Note for the driver")}
      <label class="check"><input type="checkbox" data-chg="acctSnap" data-person="${p.id}" ${p.pay && p.pay.snap ? "checked" : ""}> Pays with SNAP EBT</label></div>
    <div><div class="panel"><h3>Ownership</h3>${own}</div><div class="panel"><h3>Driving</h3>${drv}</div></div></div>
    ${has(p, "customer") ? `<h2 style="font-size:20px;color:var(--brown);margin:8px 0 12px">Box</h2>${boxEditor(p.id, false)}` : ""}
    <div class="panel"><h3>Orders</h3>${os.length ? `<table>${os.map(o => `<tr class="go" data-act="goto" data-h="#/admin/orders/${o.id}"><td>#${o.no}<span class="sub">${weekLabel(o.week)}</span></td><td class="hide-sm">${esc(getLabel(o.get))}</td><td class="r num">${money(orderTotal(o))}</td><td class="r">${statusPill(o)}</td></tr>`).join("")}</table>` : `<p class="muted">No orders yet.</p>`}</div>`;
}
const driveWeeks = () => [0, 1, 2, 3, 4, 5].map(i => addDays(S.week.id, i * 7));
ACT.ownerPay = d => { const o = person(d.person).owner; o.paid = Math.min(200, o.paid + (o.share === "plan40" ? 40 : 20)); commit(); toast("Payment recorded"); };
ACT.ownerMake = d => { const p = person(d.person); makeOwner(p, val("mkShare")); commit(); toast(p.name + " is owner #" + pad4(p.owner.no)); };
ACT.driverMake = d => { const p = person(d.person); p.roles.push("driver"); p.driver = { area: areaOf(p.hood), weeks: [] }; p.demo = p.demo || "Drives on Fridays"; commit(); };
ACT.driveWeek = (d, el) => {
  const p = person(d.person), w = p.driver.weeks;
  p.driver.weeks = el.checked ? w.concat(d.w) : w.filter(x => x !== d.w);
  commit();
};

/* ---------- delivery ---------- */

function aDelivery() {
  const ph = phase(), os = weekOrders();
  const dels = os.filter(o => o.get.type === "delivery");
  const free = drivers().filter(d => d.driver.weeks.includes(S.week.id));
  if (ph === "open") return ptitle("Delivery", "Friday, " + md(fridayOf(S.week.id))) +
    nextCard("Routes get built when orders close", `${dels.length} deliveries so far`, esc(S.settings.closes)) +
    `<div class="two"><div class="panel"><h3>Free this Friday</h3><div class="mini">${drivers().map(d => `<div class="it"><span><b>${esc(d.name)}</b><span class="s">Usually ${esc(d.driver.area)}</span></span>${d.driver.weeks.includes(S.week.id) ? '<span class="pill ok">Free</span>' : '<span class="pill">Not this week</span>'}</div>`).join("")}</div></div>
    <div class="panel"><h3>Where deliveries are going</h3><div class="mini">${Object.entries(dels.reduce((a, o) => { const k = areaOf((person(o.pid) || {}).hood); a[k] = (a[k] || 0) + 1; return a; }, {})).map(([k, n]) => `<div class="it"><span>${esc(k)}</span><b class="num">${n}</b></div>`).join("") || '<p class="muted">None yet.</p>'}</div></div></div>`;
  const routes = S.routes.filter(r => r.week === S.week.id);
  const routeCard = r => {
    const done = r.stops.filter(id => order(id) && order(id).status === "done").length;
    return `<div class="panel"><h3><span>${esc(r.name)}</span><span class="pill ${done === r.stops.length ? "ok" : ""}">${done} of ${r.stops.length}</span></h3>
      <div class="field"><select data-chg="routeDriver" data-rid="${r.id}" ${r.driver ? "" : 'style="border-color:var(--carrot);color:var(--carrot);font-weight:700"'}><option value="">Needs a driver</option>${drivers().map(d => `<option value="${d.id}" ${r.driver === d.id ? "selected" : ""}>${esc(d.name)}${d.driver.weeks.includes(S.week.id) ? "" : " (not free)"}</option>`).join("")}</select></div>
      <details class="more"><summary>Stops</summary><div class="mini">${r.stops.map(id => { const o = order(id), p = person(o.pid); return `<div class="it"><span><b>${esc(p.name)}</b><span class="s">${esc(p.addr)}</span></span>${statusPill(o)}</div>`; }).join("")}</div></details></div>`;
  };
  const spots = S.settings.spots.map(s => {
    const list = os.filter(o => o.get.type === "pickup" && o.get.spot === s.id);
    return `<div class="panel"><h3><span>${esc(s.name)}</span><span class="pill">${list.filter(o => o.status === "done").length} of ${list.length}</span></h3><p class="muted small" style="margin:-6px 0 8px">${esc(s.when)}</p>
      <details class="more"><summary>Check people in</summary><div class="mini">${list.map(o => `<div class="it"><span><b>${esc(nameOf(o.pid))}</b><span class="s">#${o.no} · ${o.items.reduce((a, i) => a + i.qty, 0)} items</span></span>${o.status === "ready" ? `<button class="btn soft small" data-act="setStatus" data-oid="${o.id}" data-k="done">Picked up</button>` : statusPill(o)}</div>`).join("") || '<p class="muted">Nobody this week.</p>'}</div></details></div>`;
  }).join("");
  return ptitle("Delivery", "Friday, " + md(fridayOf(S.week.id)), ph === "closed" ? `<button class="btn quiet" data-act="rebuildRoutes">Rebuild routes</button>` : "") +
    `<h2 style="font-size:18px;color:var(--brown);margin-bottom:10px">Routes</h2><div class="cards3">${routes.map(routeCard).join("") || '<div class="empty">No deliveries this week.</div>'}</div>
    <h2 style="font-size:18px;color:var(--brown);margin:8px 0 10px">Pickups</h2><div class="cards3">${spots}</div>`;
}
ACT.routeDriver = (d, el) => { const r = S.routes.find(x => x.id === d.rid); r.driver = el.value || null; commit(); if (el.value) toast(person(el.value).name + " has " + r.name); };
ACT.rebuildRoutes = () => { buildRoutes(); commit(); toast("Routes rebuilt"); };

/* ---------- money ---------- */

function aMoney() {
  const s = weekSummary(), cut = S.settings.coopCut, ph = phase();
  const due = S.payouts.filter(p => p.week === S.week.id && p.status === "due");
  const rec = vid => S.payouts.find(p => p.week === S.week.id && p.vid === vid);
  const rows = S.vendors.map(v => ({ v, sold: vendorSold(v.id) })).filter(x => x.sold > 0);
  return ptitle("Money", weekLabel(S.week.id)) +
    (ph === "payday" && due.length ? nextCard("Payday", `Pay ${due.length} vendors ${money(due.reduce((a, p) => a + p.payout, 0))}`, "", `<button class="btn primary" data-act="payAll">Send payouts</button>`) : "") +
    `<div class="stats">
      <div class="stat"><span>Sales</span><b class="num">${money0(s.sales)}</b><small>${money0(s.online)} online · ${money0(s.boxes)} boxes · ${money0(s.register)} register</small></div>
      <div class="stat"><span>Paid with SNAP</span><b class="num">${money0(s.snap)}</b><small>${s.sales ? Math.round(s.snap / s.sales * 100) : 0}% of sales</small></div>
      <div class="stat"><span>Co-op kept</span><b class="num">${money0(s.kept)}</b><small>after ${money0(s.discounts)} in owner savings</small></div>
      <div class="stat"><span>Owner equity</span><b class="num">${money0(ownerEquity())}</b><small>${ownerCount()} owners</small></div>
    </div>
    <div class="panel tscroll"><h3>Vendor payouts</h3><table><thead><tr><th>Vendor</th><th class="r">Sold</th><th class="r hide-sm">Co-op ${cut}%</th><th class="r">Payout</th><th class="r">Status</th></tr></thead><tbody>
    ${rows.map(x => { const r = rec(x.v.id); return `<tr><td><b>${esc(x.v.name)}</b></td><td class="r num">${money(x.sold)}</td><td class="r num hide-sm">${money(x.sold * cut / 100)}</td><td class="r num"><b>${money(vendorPayout(x.sold))}</b></td><td class="r"><span class="pill ${r && r.status === "paid" ? "ok" : ""}">${r ? (r.status === "paid" ? "Paid" : "Due") : "Monday"}</span></td></tr>`; }).join("") || `<tr><td colspan="5" class="empty">No sales yet.</td></tr>`}
    </tbody></table></div>
    <div class="panel tscroll"><h3>Past weeks</h3><table><thead><tr><th>Week</th><th class="r">Orders</th><th class="r">Sales</th><th class="r hide-sm">SNAP</th><th class="r">Kept</th><th class="r hide-sm">Paid out</th></tr></thead><tbody>
    ${S.history.map(h => `<tr><td>${weekLabel(h.week)}</td><td class="r num">${h.orders}</td><td class="r num">${money0(h.sales)}</td><td class="r num hide-sm">${money0(h.snap)}</td><td class="r num">${money0(h.kept)}</td><td class="r num hide-sm">${money0(h.paid)}</td></tr>`).join("")}
    </tbody></table>${s.roundups ? `<p class="muted small" style="margin-top:10px">${money(s.roundups)} in round-ups goes to the ${esc(S.settings.fridge)} this week.</p>` : ""}</div>`;
}
ACT.payAll = () => { sendPayouts(); commit(); toast("Payouts sent"); };

/* ---------- storage ---------- */

function aStorage() {
  return ptitle("Storage", esc(S.settings.storageName)) + `<div class="panel" style="display:flex;gap:10px;align-items:end;flex-wrap:wrap">
      <div class="field" style="margin:0"><label>Unit</label><select id="logUnit">${S.storage.map((u, i) => `<option value="${i}">${esc(u.name)}</option>`).join("")}</select></div>
      <div class="field" style="margin:0;width:110px"><label>Temp °F</label><input id="logTemp" inputmode="decimal" placeholder="36"></div>
      <button class="btn primary" data-act="logTemp">Log a check</button></div>
    <div class="units">${S.storage.map(u => { const t = u.log[0] ? u.log[0].temp : null, ok = t != null && t >= u.lo && t <= u.hi; return `<div class="panel unit"><h3>${esc(u.name)}</h3><div class="now num" style="color:${ok ? "var(--ok)" : "var(--warn)"}">${t == null ? "–" : t + "°F"}</div><div class="rng">${esc(u.rng)}</div><div class="mini">${u.log.slice(0, 5).map(l => `<div class="it"><span class="muted">${esc(l.t)}</span><span>${l.temp}°F · ${esc(l.by)}</span></div>`).join("")}</div></div>`; }).join("")}</div>`;
}
ACT.logTemp = () => {
  const t = parseFloat(val("logTemp"));
  if (isNaN(t)) { $("#logTemp").focus(); return; }
  const u = S.storage[+val("logUnit")];
  u.log.unshift({ t: "Today " + clock(), temp: t, by: initials(me().name) });
  commit();
  toast(u.name + " logged" + (t < u.lo || t > u.hi ? ". That's out of range." : ""));
};

/* ---------- settings ---------- */

function aSettings() {
  const st = S.settings;
  const num = (k, label, pre, suf) => `<div class="field"><label>${label}</label><input class="num" inputmode="decimal" value="${st[k]}" data-chg="setNum" data-f="${k}" placeholder="${pre || ""}${suf || ""}"></div>`;
  const txt = (k, label) => `<div class="field"><label>${label}</label><input value="${esc(st[k])}" data-chg="setTxt" data-f="${k}"></div>`;
  return ptitle("Settings") + `<div class="two"><div>
    <div class="panel"><h3>Prices</h3><div class="fgrid">${num("ownerDiscount", "Owner discount, %")}${num("coopCut", "Co-op share of sales, %")}${num("deliveryFee", "Delivery fee, $")}${num("ownerGoal", "Owners to open the store")}</div></div>
    <div class="panel"><h3>Schedule</h3>${txt("closes", "Orders close")}${txt("deliveryWhen", "Deliveries arrive")}</div>
    <div class="panel"><h3>Places</h3>${txt("storageName", "Where food is stored")}${txt("fridge", "Round-ups go to")}</div></div>
    <div class="panel"><h3>Pickup spots</h3>${st.spots.map((s, i) => `<div class="fgrid" style="align-items:end"><div class="field"><label>Name</label><input value="${esc(s.name)}" data-chg="spotField" data-i="${i}" data-f="name"></div><div class="field"><label>When</label><input value="${esc(s.when)}" data-chg="spotField" data-i="${i}" data-f="when"></div></div>${st.spots.length > 1 ? `<button class="btn quiet danger small" data-act="spotDel" data-i="${i}" style="margin:-6px 0 8px">Remove ${esc(s.name)}</button>` : ""}`).join("")}
      <button class="btn soft" data-act="spotAdd">Add a pickup spot</button></div></div>`;
}
ACT.setNum = (d, el) => { const n = parseFloat(el.value); if (isNaN(n) || n < 0) return toast("That needs to be a number"); S.settings[d.f] = n; commit(); toast("Saved"); };
ACT.setTxt = (d, el) => { S.settings[d.f] = el.value.trim(); commit(); toast("Saved"); };
ACT.spotField = (d, el) => { S.settings.spots[+d.i][d.f] = el.value.trim(); commit(); toast("Saved"); };
ACT.spotAdd = () => { S.settings.spots.push({ id: uid("s"), name: "New spot", when: "Friday 4 to 7" }); commit(); };
ACT.spotDel = d => { S.settings.spots.splice(+d.i, 1); commit(); };
