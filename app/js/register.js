/* Register for pop-ups now and the store later. It sells what's on the co-op shelf. */

const POS = { cat: "All", ticket: {}, owner: null, tender: "card", paid: null };

function registerPage() {
  const prods = S.products.filter(p => p.active && vendor(p.vid));
  const cats = ["All"].concat([...new Set(prods.map(p => p.cat))]);
  const shown = prods.filter(p => POS.cat === "All" || p.cat === POS.cat);
  const who = POS.owner ? person(POS.owner) : null;
  const lines = Object.keys(POS.ticket).filter(id => POS.ticket[id] > 0).map(id => ({ p: product(id), q: POS.ticket[id] }));
  const total = lines.reduce((a, l) => a + priceFor(l.p, who) * l.q, 0);
  const reg = lines.reduce((a, l) => a + l.p.price * l.q, 0);
  const snap = lines.filter(l => l.p.snap).reduce((a, l) => a + priceFor(l.p, who) * l.q, 0);
  const tiles = shown.map(p => {
    const left = (p.shelf || 0) - (POS.ticket[p.id] || 0);
    return `<button class="tile" data-act="posAdd" data-id="${p.id}" style="background:${TINT[p.icon]}" ${left > 0 ? "" : "disabled"}>${ico(p.icon)}<b>${esc(p.name)}</b><span class="num">${money(priceFor(p, who))} · ${esc(p.unit)}</span><span>${left > 0 ? left + " on the shelf" : "None on the shelf"}</span></button>`;
  }).join("");
  const ownerBox = who
    ? `<div class="ownerbox"><span class="avatar" style="width:34px;height:34px;font-size:13px">${initials(who.name)}</span><div><b>${esc(who.name)}</b><span>Owner #${pad4(who.owner.no)} · owner prices on</span></div><button data-act="posOwnerClear">Remove</button></div>`
    : `<input list="ownersList" placeholder="Owner number or name" data-chg="posOwner"><datalist id="ownersList">${S.people.filter(p => p.owner).map(p => `<option value="#${pad4(p.owner.no)} ${esc(p.name)}">`).join("")}</datalist>`;
  return `<div class="pos">
    <div class="pos-left">
      <div class="pos-top"><a class="btn quiet small" href="#/admin/today">‹ Back office</a><img src="../assets/seal.png" alt=""><div><b>Register</b><br><span class="muted small">${phase() === "delivering" || phase() === "payday" ? "Saturday pop-up" : "Shelf sales"}</span></div>
        <div class="chips">${cats.map(c => `<button class="chip${c === POS.cat ? " on" : ""}" data-act="posCat" data-k="${esc(c)}">${esc(c)}</button>`).join("")}</div></div>
      <div class="tiles">${tiles}</div>
    </div>
    <div class="ticket">
      <div class="tt">${ownerBox}</div>
      <div class="tlines">${lines.map(l => `<div class="line"><span class="nm">${esc(l.p.name)}<small>${esc(vendor(l.p.vid).name)}${l.p.snap ? "" : " · not SNAP"}</small></span>${stepper("posDec", "posAdd", l.p.id, l.q, l.q >= (l.p.shelf || 0))}<span class="num" style="min-width:58px;text-align:right">${money(priceFor(l.p, who) * l.q)}</span></div>`).join("") || `<p class="muted" style="padding:20px 0">Tap an item to start a sale.</p>`}</div>
      <div class="tfoot">
        ${who && reg > total ? `<div class="row" style="color:var(--ok);font-weight:700"><span>Owner savings</span><span class="num">${money(reg - total)}</span></div>` : ""}
        <div class="row big"><span>Total</span><span class="num">${money(total)}</span></div>
        ${POS.tender === "snap" ? `<div class="row"><span>SNAP EBT</span><span class="num">${money(snap)}</span></div><div class="row"><span>Card</span><span class="num">${money(total - snap)}</span></div>` : ""}
        <div class="tenders">${[["card", "Card / Tap"], ["snap", "SNAP + card"], ["cash", "Cash"]].map(t => `<button class="tender${POS.tender === t[0] ? " on" : ""}" data-act="posTender" data-k="${t[0]}">${t[1]}</button>`).join("")}</div>
        <button class="btn primary block" data-act="posCharge" ${total ? "" : "disabled"}>Charge ${money(total)}</button>
      </div>
      ${POS.paid ? `<div class="scrim on" style="position:absolute;background:rgba(255,255,255,.97)"><div class="done"><div class="tick">✓</div><h2>Paid</h2><p>${esc(POS.paid)}</p><button class="btn soft" data-act="posNew" style="margin-top:14px">New sale</button></div></div>` : ""}
    </div>
  </div>`;
}
ACT.posCat = d => { POS.cat = d.k; commit(); };
ACT.posAdd = d => { const p = product(d.id); if ((POS.ticket[d.id] || 0) >= (p.shelf || 0)) return; POS.ticket[d.id] = (POS.ticket[d.id] || 0) + 1; commit(); };
ACT.posDec = d => { POS.ticket[d.id] = Math.max(0, (POS.ticket[d.id] || 0) - 1); commit(); };
ACT.posTender = d => { POS.tender = d.k; commit(); };
ACT.posOwnerClear = () => { POS.owner = null; commit(); };
ACT.posOwner = (d, el) => {
  const q = el.value.trim().toLowerCase(), m = q.match(/#?0*(\d+)/);
  const p = S.people.find(x => x.owner && ((m && x.owner.no === +m[1]) || x.name.toLowerCase() === q));
  if (!p) return toast("No owner found");
  POS.owner = p.id;
  commit();
};
ACT.posCharge = () => {
  const who = POS.owner ? person(POS.owner) : null;
  const items = Object.keys(POS.ticket).filter(id => POS.ticket[id] > 0).map(id => ({ pid: id, qty: POS.ticket[id] }));
  if (!items.length) return;
  const o = makeOrder(who ? who.id : null, items, { type: "inperson" }, POS.tender, "register");
  items.forEach(i => { const p = product(i.pid); p.shelf = Math.max(0, (p.shelf || 0) - i.qty); });
  const t = orderTotal(o);
  POS.paid = money(t) + (POS.tender === "snap" ? ", " + money(snapPart(o)) + " on EBT" : POS.tender === "cash" ? " in cash" : " on card") + (who ? ". Receipt texted to " + who.name.split(" ")[0] + "." : ".");
  POS.ticket = {};
  commit();
};
ACT.posNew = () => { POS.paid = null; POS.owner = null; POS.tender = "card"; commit(); };
