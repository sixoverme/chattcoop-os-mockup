/* Vendor portal. Admins see the same pages inside the back office and can change anything for the vendor. */

let PFORM = null;

const VNAV = base => [
  { k: "home", label: "Home", href: base + "/home", icon: "home" },
  { k: "week", label: "This week", href: base + "/week", icon: "today" },
  { k: "products", label: "Products", href: base + "/products", icon: "box" },
  { k: "page", label: "My page", href: base + "/page", icon: "page" },
  { k: "money", label: "Money", href: base + "/money", icon: "money" },
  { k: "settings", label: "Settings", href: base + "/settings", icon: "settings" }
];

function vendorRoute(vid, tab) {
  const v = vendor(vid), nav = VNAV("#/vendor");
  const body = tab === "more" ? morePage(nav) : vendorBody(v, tab, "#/vendor", false);
  return shell({ org: v.name, sub: "Vendor portal", nav, active: tab, body, base: "#/vendor" });
}
function vendorBody(v, tab, base, admin) {
  if (tab === "week") return vWeek(v, admin);
  if (tab === "products") return vProducts(v, admin);
  if (tab === "page") return vPage(v, admin);
  if (tab === "money") return vMoney(v, admin);
  if (tab === "settings") return vSettings(v, admin);
  return vHome(v, base);
}
const vProds = v => S.products.filter(p => p.vid === v.id);

function vHome(v, base) {
  const ph = phase(), st = S.settings;
  const prods = vProds(v).filter(p => p.active);
  const sold = vendorSold(v.id), units = prods.reduce((a, p) => a + soldOf(p.id), 0);
  const bring = prods.filter(p => soldOf(p.id) > 0).map(p => soldOf(p.id) + " " + p.name.toLowerCase()).join(", ");
  let card;
  if (ph === "open" && !v.posted) card = nextCard("This week", "Tell us what you're bringing Friday", "Orders close " + esc(st.closes) + ".", `<a class="btn primary" href="${base}/week">Post my list</a>`);
  else if (ph === "open") card = nextCard("This week", `You're posted. ${units} sold so far.`, "Change your amounts until " + esc(st.closes) + ".", `<a class="btn soft" href="${base}/week">Change my list</a>`);
  else if (ph === "closed") card = nextCard("Friday at " + esc(v.dropoff), "Bring " + (bring || "nothing this week"), esc(st.storageName), `<a class="btn primary" href="${base}/week">See the list</a>`);
  else if (ph === "delivering") card = nextCard("Today", "Drop-off at " + esc(v.dropoff), esc(st.storageName));
  else { const p = S.payouts.find(x => x.week === S.week.id && x.vid === v.id); card = nextCard("Payday", p ? "Your payout: " + money(p.payout) : "No sales this week", p ? (p.status === "paid" ? "Sent." : "Goes out today.") : "", `<a class="btn soft" href="${base}/money">See money</a>`); }
  const last = S.payouts.filter(p => p.vid === v.id && p.status === "paid").sort((a, b) => b.week.localeCompare(a.week))[0];
  return ptitle("Hi, " + esc(v.contact || v.name), weekLabel(S.week.id)) + card + `<div class="cards3">
    <a class="panel link" href="${base}/money"><h3>Sold this week</h3><div class="big num">${money(sold)}</div><span class="muted small">${units} items</span></a>
    <a class="panel link" href="${base}/page"><h3>Your page</h3><div class="namecell"><span class="prow-icon" style="background:${v.color}"><span style="background:#fff;border-radius:50%;width:26px;height:26px;display:grid;place-items:center">${ico(v.icon)}</span></span><b>${esc(v.name)}</b></div><p class="muted small" style="margin-top:8px">${esc(v.story.slice(0, 80))}${v.story.length > 80 ? "…" : ""}</p></a>
    <a class="panel link" href="${base}/money"><h3>Last payout</h3><div class="big num">${last ? money(last.payout) : "None yet"}</div><span class="muted small">${last ? weekLabel(last.week) : ""}</span></a>
  </div>`;
}

function vWeek(v, admin) {
  const open = phase() === "open";
  const prods = vProds(v).filter(p => p.active);
  const rows = prods.map(p => {
    const sold = soldOf(p.id);
    return `<tr><td><div class="namecell"><span class="prow-icon hide-sm" style="background:${TINT[p.icon]}">${ico(p.icon)}</span><div><b>${esc(p.name)}</b><span class="sub">${esc(p.unit)} · ${money(p.price)}</span></div></div></td>
      <td class="r"><input class="qtyin num" type="number" min="0" inputmode="numeric" value="${p.avail || 0}" data-chg="vAvail" data-id="${p.id}" ${open ? "" : "disabled"}></td>
      <td class="r"><input class="qtyin num" type="number" min="0" inputmode="numeric" value="${p.shelf || 0}" data-chg="vShelf" data-id="${p.id}"></td>
      <td class="r num"><b>${sold}</b></td></tr>`;
  }).join("");
  const status = v.posted ? `<span class="pill ok">Posted</span>` : `<span class="pill warn">Not posted</span>`;
  let acts = "";
  if (open && !v.posted) acts = `<button class="btn primary" data-act="vPost" data-vid="${v.id}">Post ${admin ? "for " + esc(v.contact) : "my list"}</button>`;
  else if (open) acts = `<button class="btn quiet" data-act="vUnpost" data-vid="${v.id}">Take it down</button>`;
  const sub = open ? (admin ? "Fill this in for them, or text them to do it." : "How many you can sell online, and how many you'll leave on the co-op shelf.") : "Orders are closed. Bring what sold, plus the shelf stock.";
  return ptitle("This week " + status, sub, acts) + `<div class="panel tscroll"><table>
    <thead><tr><th>Item</th><th class="r">Online</th><th class="r">Shelf</th><th class="r">${open ? "Sold" : "Bring"}</th></tr></thead>
    <tbody>${rows || `<tr><td colspan="4" class="empty">No products yet.</td></tr>`}</tbody></table></div>
    ${prods.length ? "" : `<a class="btn soft" href="${admin ? "#/admin/vendors/" + v.id + "/products" : "#/vendor/products"}">Add a product</a>`}`;
}
ACT.vAvail = (d, el) => {
  const p = product(d.id), n = Math.max(0, parseInt(el.value, 10) || 0), sold = soldOf(p.id);
  p.avail = Math.max(n, sold);
  if (n < sold) toast(sold + " already sold, so " + sold + " is the lowest it can go");
  commit();
};
ACT.vShelf = (d, el) => { product(d.id).shelf = Math.max(0, parseInt(el.value, 10) || 0); commit(); };
ACT.vPost = d => { vendor(d.vid).posted = true; commit(); toast("Posted. It's live in the shop."); };
ACT.vUnpost = d => { vendor(d.vid).posted = false; commit(); toast("Taken down from the shop"); };

function vProducts(v, admin) {
  const prods = vProds(v);
  return ptitle("Products", prods.length + " in the catalog", `<button class="btn primary" data-act="prodNew" data-vid="${v.id}">Add a product</button>`) +
    `<div class="panel"><table><thead><tr><th>Item</th><th class="r">Price</th><th class="hide-sm">Kind</th><th>In the shop</th><th></th></tr></thead><tbody>
    ${prods.map(p => `<tr style="${p.active ? "" : "opacity:.55"}"><td><div class="namecell"><span class="prow-icon" style="background:${TINT[p.icon]}">${ico(p.icon)}</span><div><b>${esc(p.name)}</b><span class="sub">${esc(p.unit)}</span></div></div></td>
      <td class="r num">${money(p.price)}<span class="sub">${money(ownerPrice(p))} owners</span></td>
      <td class="hide-sm">${esc(p.cat)} ${p.snap ? "" : '<span class="pill">not SNAP</span>'}</td>
      <td><label class="check" style="margin:0"><input type="checkbox" data-chg="prodActive" data-id="${p.id}" ${p.active ? "checked" : ""}></label></td>
      <td class="r"><button class="btn small" data-act="prodEdit" data-id="${p.id}">Edit</button></td></tr>`).join("") || `<tr><td colspan="5" class="empty">Nothing yet.</td></tr>`}
    </tbody></table></div>`;
}
function productForm() {
  const f = PFORM;
  return `<h2>${f.id ? "Edit " + esc(f.name) : "Add a product"}</h2>
    <div class="field"><label>Name</label><input id="pfName" value="${esc(f.name)}" placeholder="Collard greens"></div>
    <div class="fgrid"><div class="field"><label>Sold by the</label><input id="pfUnit" value="${esc(f.unit)}" placeholder="bunch, dozen, 2 lb bag"></div>
    <div class="field"><label>Price</label><input id="pfPrice" inputmode="decimal" value="${f.price ? f.price.toFixed(2) : ""}" placeholder="3.00"></div></div>
    <div class="field"><label>Kind</label><input id="pfCat" list="cats" value="${esc(f.cat)}" placeholder="Produce"><datalist id="cats">${categories().map(c => `<option>${esc(c)}</option>`).join("")}</datalist></div>
    <label class="check"><input type="checkbox" id="pfSnap" ${f.snap ? "checked" : ""}> SNAP EBT can pay for it</label>
    <div class="field"><label>Picture</label></div>
    <div class="iconpick">${ICONS.map(i => `<button class="${f.icon === i ? "on" : ""}" data-act="pfIcon" data-k="${i}" style="background:${f.icon === i ? "" : TINT[i]}">${ico(i)}</button>`).join("")}</div>
    <div class="acts" style="margin-top:16px"><button class="btn" data-act="closeModal">Cancel</button><button class="btn primary" data-act="prodSave">Save</button></div>`;
}
ACT.prodNew = d => { PFORM = { id: null, vid: d.vid, name: "", unit: "", price: 0, cat: "", snap: true, icon: vendor(d.vid).icon }; openModal(productForm()); };
ACT.prodEdit = d => { PFORM = Object.assign({}, product(d.id)); openModal(productForm()); };
ACT.pfIcon = d => {
  Object.assign(PFORM, { name: val("pfName"), unit: val("pfUnit"), price: parseFloat(val("pfPrice")) || 0, cat: val("pfCat"), snap: val("pfSnap"), icon: d.k });
  $("#modal .modal").innerHTML = productForm();
};
ACT.prodSave = () => {
  const name = val("pfName"), price = parseFloat(val("pfPrice"));
  if (!name) { $("#pfName").focus(); return toast("Give it a name"); }
  if (!(price > 0)) { $("#pfPrice").focus(); return toast("Add a price"); }
  const f = Object.assign(PFORM, { name, unit: val("pfUnit") || "each", price: r2(price), cat: val("pfCat") || "Produce", snap: val("pfSnap") });
  if (f.id) Object.assign(product(f.id), f);
  else S.products.push(Object.assign(f, { id: uid("x"), avail: 0, shelf: 0, active: true }));
  closeModal();
  commit();
  toast(f.name + " saved");
};
ACT.prodActive = (d, el) => { product(d.id).active = el.checked; commit(); };

function vPage(v, admin) {
  const f = (k, label, extra) => `<div class="field"><label>${label}</label><input value="${esc(v[k])}" data-chg="vField" data-vid="${v.id}" data-f="${k}" ${extra || ""}></div>`;
  const prods = S.products.filter(p => p.vid === v.id && inShop(p)).length;
  return ptitle(admin ? "Their page" : "My page", "How you look in the co-op", `<a class="btn soft" href="#/shop/farm/${v.id}">See it in the shop</a>`) + `<div class="two">
    <div class="panel">
      ${f("name", "Farm or business name")}
      <div class="fgrid">${f("place", "Where you are")}${f("contact", "Your first name")}</div>
      <div class="field"><label>Your story</label><textarea data-chg="vField" data-vid="${v.id}" data-f="story">${esc(v.story)}</textarea></div>
      <div class="field"><label>Color</label></div>
      <div class="swatches">${COLORS.map(c => `<button class="${v.color === c ? "on" : ""}" style="background:${c}" data-act="vColor" data-vid="${v.id}" data-k="${c}" aria-label="Color"></button>`).join("")}</div>
      <div class="field" style="margin-top:14px"><label>Picture</label></div>
      <div class="iconpick">${ICONS.map(i => `<button class="${v.icon === i ? "on" : ""}" data-act="vIcon" data-vid="${v.id}" data-k="${i}" style="background:${v.icon === i ? "" : TINT[i]}">${ico(i)}</button>`).join("")}</div>
    </div>
    <div class="preview"><a class="vcard" href="#/shop/farm/${v.id}"><div class="band" style="background:${v.color}"><span>${ico(v.icon)}</span></div><div class="vb"><h4>${esc(v.name)}</h4><p>${esc(v.place)} · ${prods ? prods + " things this week" : "Back soon"}</p><p>${esc(v.story)}</p></div></a></div>
  </div>`;
}
ACT.vField = (d, el) => { vendor(d.vid)[d.f] = el.value.trim(); commit(); toast("Saved"); };
ACT.vColor = d => { vendor(d.vid).color = d.k; commit(); };
ACT.vIcon = d => { vendor(d.vid).icon = d.k; commit(); };

function vMoney(v) {
  const sold = vendorSold(v.id), cut = S.settings.coopCut;
  const hist = S.payouts.filter(p => p.vid === v.id).sort((a, b) => b.week.localeCompare(a.week));
  const now = hist.find(p => p.week === S.week.id);
  return ptitle("Money", "Paid every Monday for the week before") + `<div class="stats">
      <div class="stat"><span>Sold this week</span><b class="num">${money(sold)}</b><small>at full price</small></div>
      <div class="stat"><span>Co-op share</span><b class="num">${money(sold * cut / 100)}</b><small>${cut}%</small></div>
      <div class="stat"><span>Your payout</span><b class="num">${money(vendorPayout(sold))}</b><small>${now ? (now.status === "paid" ? "Sent" : "Goes out Monday") : "Monday after drop-off"}</small></div>
      <div class="stat"><span>Paid to</span><b style="font-size:18px">Bank ending 0412</b><small>Direct deposit</small></div>
    </div>
    <div class="panel"><h3>Payouts</h3><table><thead><tr><th>Week</th><th class="r">Sold</th><th class="r">Payout</th><th class="r">Status</th></tr></thead><tbody>
    ${hist.map(p => `<tr><td>${weekLabel(p.week)}</td><td class="r num">${money(p.sold)}</td><td class="r num"><b>${money(p.payout)}</b></td><td class="r"><span class="pill ${p.status === "paid" ? "ok" : ""}">${p.status === "paid" ? "Paid" : "Due"}</span></td></tr>`).join("") || `<tr><td colspan="4" class="empty">No payouts yet.</td></tr>`}
    </tbody></table></div>`;
}

function vSettings(v, admin) {
  const times = ["7:00", "7:15", "7:30", "7:45", "8:00", "8:15", "8:30", "8:45", "9:00"];
  return ptitle("Settings") + `<div class="two"><div class="panel">
    <h3>How we reach ${admin ? esc(v.contact) : "you"}</h3>
    <div class="opts">${optBtn("vTalk", "text", "Text me", "Reply with what you're bringing", v.talksBy === "text", `data-vid="${v.id}"`)}${optBtn("vTalk", "login", "I'll log in", "Update this portal myself", v.talksBy === "login", `data-vid="${v.id}"`)}</div>
    <div class="fgrid" style="margin-top:14px">
      <div class="field"><label>Cell phone</label><input value="${esc(v.phone)}" inputmode="tel" data-chg="vField" data-vid="${v.id}" data-f="phone"></div>
      <div class="field"><label>Email</label><input value="${esc(v.email)}" data-chg="vField" data-vid="${v.id}" data-f="email"></div>
    </div>
    <label class="check"><input type="checkbox" data-chg="vRepeat" data-vid="${v.id}" ${v.repeat ? "checked" : ""}> Post the same list every week unless I change it</label>
  </div>
  <div class="panel"><h3>Friday drop-off</h3>
    <div class="field"><label>Time</label><select data-chg="vField" data-vid="${v.id}" data-f="dropoff">${times.map(t => `<option ${t === v.dropoff ? "selected" : ""}>${t}</option>`).join("")}</select></div>
    <p class="muted small">${esc(S.settings.storageName)}</p>
  </div></div>`;
}
ACT.vTalk = d => { vendor(d.vid).talksBy = d.k; commit(); };
ACT.vRepeat = (d, el) => { vendor(d.vid).repeat = el.checked; commit(); };
