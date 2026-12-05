/* Driver app. Built for a phone. */

const DNAV = [
  { k: "today", label: "My route", href: "#/driver/today", icon: "route" },
  { k: "fridays", label: "My Fridays", href: "#/driver/fridays", icon: "cal" }
];

function driverRoute(tab) {
  const body = tab === "fridays" ? dFridays(me()) : dToday(me());
  return shell({ org: "Chatt Co-op", sub: "Drivers", nav: DNAV, active: tab === "fridays" ? "fridays" : "today", body, base: "#/driver", narrow: true });
}

function routeMap(stops, at) {
  const n = stops.length;
  const pts = stops.map((o, i) => [24 + i * (272 / Math.max(1, n - 1)), 92 + Math.round(52 * Math.sin(i * 1.3 + o.no % 5))]);
  let g = '<rect width="320" height="180" fill="#eef0e4"/><path d="M0 40 L320 30 M0 110 L320 100 M0 160 L320 155 M60 0 L70 180 M140 0 L135 180 M230 0 L240 180" stroke="#fff" stroke-width="7"/><path d="M0 70 C80 56 160 84 320 64" stroke="#fff" stroke-width="11" fill="none"/><rect x="160" y="124" width="56" height="34" rx="8" fill="#d6e2bb"/>';
  g += `<polyline points="${pts.map(p => p.join(",")).join(" ")}" fill="none" stroke="#0b7574" stroke-width="3" opacity=".5"/>`;
  pts.forEach((p, i) => {
    const done = stops[i].status === "done", cur = i === at;
    g += `<circle cx="${p[0]}" cy="${p[1]}" r="${cur ? 12 : 9}" fill="${cur ? "#d4622a" : done ? "#9fb8b7" : "#0b7574"}" stroke="#fff" stroke-width="2.5"/><text x="${p[0]}" y="${p[1] + 4}" text-anchor="middle" font-size="${cur ? 11 : 9}" font-weight="800" fill="#fff" font-family="Maven Pro,sans-serif">${done ? "✓" : i + 1}</text>`;
  });
  return `<svg class="map" viewBox="0 0 320 180">${g}</svg>`;
}

function dToday(u) {
  const ph = phase(), first = esc(u.name.split(" ")[0]), fri = "Friday, " + md(fridayOf(S.week.id));
  const r = S.routes.find(x => x.week === S.week.id && x.driver === u.id);
  const free = u.driver.weeks.includes(S.week.id);
  if (ph === "open") return ptitle("Hi, " + first, fri) + nextCard("This Friday", free ? "You're down to drive" : "You're off this Friday", "Routes go out Thursday, after orders close.", `<a class="btn soft" href="#/driver/fridays">Change my Fridays</a>`);
  if (!r) return ptitle("Hi, " + first, fri) + nextCard("This Friday", "No route for you this week", free ? "Nikki can still add you." : "You marked this Friday off.", `<a class="btn soft" href="#/driver/fridays">Change my Fridays</a>`);
  const stops = r.stops.map(order).filter(Boolean);
  const list = `<details class="more"><summary>All ${stops.length} stops</summary><div class="mini">${stops.map((o, i) => { const p = person(o.pid); return `<div class="it"><span><b>${i + 1}. ${esc(p.name)}</b><span class="s">${esc(p.addr)}</span></span>${statusPill(o)}</div>`; }).join("")}</div></details>`;
  if (ph === "closed") return ptitle("Hi, " + first, fri) + nextCard("Tomorrow", `${esc(r.name)}: ${stops.length} stops`, "Bags are ready at " + esc(S.settings.storageName) + " by 2.") + `<div class="panel">${routeMap(stops, -1)}${list}</div>`;
  const doneN = stops.filter(o => o.status === "done").length;
  if (ph === "payday" || doneN === stops.length) return ptitle("Route done", esc(r.name)) + `<div class="panel done"><div class="tick">✓</div><h2>${doneN} of ${stops.length} delivered</h2><p>Thank you, ${first}. Bags go back to the kitchen.</p></div>`;
  const at = stops.findIndex(o => o.status !== "done");
  const o = stops[at], p = person(o.pid);
  const nItems = o.items.reduce((a, i) => a + i.qty, 0), cold = o.items.some(i => isCold(product(i.pid)));
  const maps = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(p.addr + ", Chattanooga, TN");
  return ptitle(esc(r.name), `${doneN} of ${stops.length} delivered`) + `<div class="prog"><i style="width:${doneN / stops.length * 100}%"></i></div>
    ${routeMap(stops, at)}
    <div class="panel stopcard" style="margin-top:14px"><div class="k">Stop ${at + 1} of ${stops.length}${o.flag ? " · second try" : ""}</div><h2>${esc(p.name)}</h2><div class="addr">${esc(p.addr)}</div>
      <div class="bags"><span class="pill">${Math.ceil(nItems / 4)} bag${Math.ceil(nItems / 4) > 1 ? "s" : ""}</span>${cold ? '<span class="pill teal">1 cold bag</span>' : ""}${o.pay === "snap" ? "" : ""}</div>
      ${p.note ? `<div class="note">${esc(p.note)}</div>` : ""}
      <div class="acts"><a class="btn" href="${maps}" target="_blank" rel="noopener">Directions</a><button class="btn" data-act="dNotHome" data-oid="${o.id}">Not home</button><button class="btn primary" data-act="dDone" data-oid="${o.id}">Delivered</button></div>
    </div>${list}`;
}
ACT.dDone = d => { const o = order(d.oid); o.status = "done"; o.photo = true; o.doneAt = clock(); delete o.flag; commit(); toast("Delivered. " + person(o.pid).name.split(" ")[0] + " got a text with the photo."); };
ACT.dNotHome = d => {
  const o = order(d.oid), r = S.routes.find(x => x.stops.includes(o.id));
  o.flag = "Not home";
  r.stops = r.stops.filter(id => id !== o.id).concat(o.id);
  commit();
  toast("Moved to the end. " + person(o.pid).name.split(" ")[0] + " got a text.");
};

function dFridays(u) {
  const areas = [...new Set(Object.values(AREAS))];
  return ptitle("My Fridays", "Which Fridays you can drive") + `<div class="panel"><div class="mini weeks">${driveWeeks().map(w => `<label class="it"><span><b>Friday, ${md(fridayOf(w))}</b></span><input type="checkbox" data-chg="driveWeek" data-person="${u.id}" data-w="${w}" ${u.driver.weeks.includes(w) ? "checked" : ""} style="width:22px;height:22px;accent-color:var(--teal)"></label>`).join("")}</div></div>
    <div class="panel"><div class="field" style="margin:0"><label>Part of town you know best</label><select data-chg="dArea" data-person="${u.id}">${areas.map(a => `<option ${u.driver.area === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select></div></div>`;
}
ACT.dArea = (d, el) => { person(d.person).driver.area = el.value; commit(); toast("Saved"); };
