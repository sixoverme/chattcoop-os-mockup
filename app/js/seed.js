/* Demo data. Everything here is made up. */

const SEED_VERSION = 4;
const ICONS = ["greens", "sweetpot", "squash", "apple", "eggs", "milk", "bread", "honey", "beef", "soap"];
const TINT = { greens: "#e5efd6", sweetpot: "#f6e2d6", squash: "#f8ecd4", apple: "#f4dede", eggs: "#f6efe2", milk: "#e2eff4", bread: "#f5e7d2", honey: "#fbefcf", beef: "#f4e2e2", soap: "#ece6f4" };
const COLORS = ["#4f8a3a", "#b4562e", "#7a1f2b", "#2f6f8f", "#a8742f", "#8d7bb0", "#0b7574", "#b8434a"];
const SHARES = { "200": "$200 share", "20": "$20 share", plan40: "$40 a year", plan20: "$20 a year" };

/* Neighborhoods group into delivery areas. A typed neighborhood not listed lands in "Other". */
const AREAS = {
  "North Shore": "North", "Hixson": "North", "Red Bank": "North", "Riverview": "North",
  "East Lake": "East Lake", "East Ridge": "East Lake", "Highland Park": "East Lake", "Ridgedale": "East Lake", "Clifton Hills": "East Lake",
  "Brainerd": "Brainerd", "Glenwood": "Brainerd", "Avondale": "Brainerd", "East Chattanooga": "Brainerd",
  "Southside": "Downtown", "St. Elmo": "Downtown", "Alton Park": "Downtown", "Downtown": "Downtown"
};
const STREETS = {
  "North": ["Frazier Ave", "Hixson Pike", "Dayton Blvd", "Mississippi Ave", "Tremont St"],
  "East Lake": ["Bennett Ave", "Dodds Ave", "E 23rd St", "4th Ave", "S Lyerly St", "E 32nd St", "Clio Ave", "S Hawthorne St"],
  "Brainerd": ["Brainerd Rd", "Glenwood Dr", "N Moore Rd", "Wilcox Blvd", "Dodson Ave"],
  "Downtown": ["Main St", "Williams St", "Tennessee Ave", "St Elmo Ave", "Alton Park Blvd", "Cowart St"]
};

function rng(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function seed() {
  const R = rng(20261206);
  const pick = a => a[Math.floor(R() * a.length)];
  const int = (a, b) => a + Math.floor(R() * (b - a + 1));
  const WEEK = "2026-12-06";
  const DRIVE_WEEKS = ["2026-12-06", "2026-12-13", "2026-12-20", "2026-12-27", "2027-01-03", "2027-01-10"];

  const settings = {
    ownerDiscount: 10, coopCut: 20, deliveryFee: 5, ownerGoal: 2000,
    closes: "Wednesday at 9pm", deliveryWhen: "Friday afternoon",
    spots: [
      { id: "southside", name: "Southside", when: "Friday 4 to 7" },
      { id: "eastlake", name: "East Lake", when: "Friday 4 to 7" },
      { id: "popup", name: "Saturday pop-up", when: "Saturday 9 to 1" }
    ],
    storageName: "Southside shared kitchen, Unit 4",
    fridge: "Southside community fridge"
  };

  const vendors = [
    { id: "lowgap", name: "Low Gap Farm", contact: "Dana", place: "Rhea County", icon: "greens", color: "#4f8a3a", talksBy: "text", dropoff: "7:00", phone: "423-555-0131", email: "dana@lowgap.example", posted: true, repeat: true,
      story: "Two acres of greens and roots, grown without sprays. Dana has worked this hollow since 2014." },
    { id: "ruths", name: "Ruth's Ridge Eggs", contact: "Ruth", place: "Walden Ridge", icon: "eggs", color: "#a8742f", talksBy: "text", dropoff: "7:15", phone: "423-555-0144", email: "", posted: true, repeat: true,
      story: "Four hundred hens on pasture, moved to fresh grass every few days." },
    { id: "twocreeks", name: "Two Creeks Dairy", contact: "Marlon", place: "Bradley County", icon: "milk", color: "#2f6f8f", talksBy: "login", dropoff: "7:30", phone: "423-555-0152", email: "marlon@twocreeks.example", posted: true, repeat: false,
      story: "A small Jersey herd. Milk is bottled the day before drop-off." },
    { id: "cumberland", name: "Cumberland Pasture Beef", contact: "Wes", place: "Sequatchie Valley", icon: "beef", color: "#b8434a", talksBy: "login", dropoff: "7:45", phone: "423-555-0167", email: "wes@cumberland.example", posted: true, repeat: true,
      story: "Grass-fed beef from a family herd, processed at a USDA plant nearby." },
    { id: "coldspring", name: "Cold Spring Bakehouse", contact: "Imani", place: "St. Elmo", icon: "bread", color: "#a8742f", talksBy: "login", dropoff: "8:00", phone: "423-555-0178", email: "imani@coldspring.example", posted: true, repeat: true,
      story: "Naturally leavened bread, baked Thursday night for Friday." },
    { id: "highpoint", name: "High Point Orchard", contact: "Gene", place: "Signal Mountain", icon: "apple", color: "#7a1f2b", talksBy: "text", dropoff: "8:15", phone: "423-555-0181", email: "", posted: true, repeat: false,
      story: "Old Southern apple varieties on a ridge-top orchard. Cider pressed in December." },
    { id: "beeline", name: "Bee Line Apiary", contact: "Rosa", place: "East Ridge", icon: "honey", color: "#a8742f", talksBy: "text", dropoff: "8:30", phone: "423-555-0193", email: "", posted: false, repeat: false,
      story: "Thirty hives in East Ridge backyards. Wildflower in summer, sourwood when it comes." },
    { id: "laurel", name: "Laurel & Lye", contact: "Bea", place: "North Chattanooga", icon: "soap", color: "#8d7bb0", talksBy: "login", dropoff: "8:30", phone: "423-555-0106", email: "bea@laurel.example", posted: false, repeat: false,
      story: "Goat milk soap and balms, cured six weeks." }
  ];

  const P = (id, vid, name, unit, price, cat, icon, avail, shelf, snap) => ({ id, vid, name, unit, price, cat, icon, avail, shelf, snap: snap !== false, active: true });
  const products = [
    P("collards", "lowgap", "Collard greens", "bunch", 3, "Produce", "greens", 50, 8),
    P("kale", "lowgap", "Lacinato kale", "bunch", 3, "Produce", "greens", 30, 6),
    P("sweetpot", "lowgap", "Sweet potatoes", "2 lb bag", 4, "Produce", "sweetpot", 40, 10),
    P("squash", "lowgap", "Butternut squash", "each", 3.5, "Produce", "squash", 30, 6),
    P("eggs", "ruths", "Pastured eggs", "dozen", 6, "Eggs & dairy", "eggs", 70, 12),
    P("duckeggs", "ruths", "Duck eggs", "half dozen", 7, "Eggs & dairy", "eggs", 12, 2),
    P("milk", "twocreeks", "Whole milk", "half gallon", 5.5, "Eggs & dairy", "milk", 64, 8),
    P("butter", "twocreeks", "Cultured butter", "8 oz", 7, "Eggs & dairy", "milk", 20, 4),
    P("beef", "cumberland", "Ground beef", "1 lb", 9, "Meat", "beef", 48, 10),
    P("roast", "cumberland", "Chuck roast", "about 3 lb", 27, "Meat", "beef", 10, 2),
    P("bread", "coldspring", "Sourdough loaf", "each", 8, "Bread & pantry", "bread", 52, 10),
    P("rolls", "coldspring", "Cinnamon rolls", "4 pack", 10, "Bread & pantry", "bread", 20, 4),
    P("apples", "highpoint", "Arkansas Black apples", "3 lb bag", 6, "Produce", "apple", 58, 10),
    P("cider", "highpoint", "Apple cider", "half gallon", 8, "Bread & pantry", "apple", 24, 6),
    P("honey", "beeline", "Wildflower honey", "12 oz jar", 11, "Bread & pantry", "honey", 24, 6),
    P("sourwood", "beeline", "Sourwood honey", "12 oz jar", 14, "Bread & pantry", "honey", 10, 2),
    P("soap", "laurel", "Goat milk soap", "bar", 7, "Home", "soap", 14, 6, false),
    P("balm", "laurel", "Lip balm", "tube", 4, "Home", "soap", 20, 8, false)
  ];
  const prodById = id => products.find(p => p.id === id);

  const FIRST = ["Aaliyah", "Alan", "Ana", "Andrea", "Angela", "Barbara", "Ben", "Beverly", "Brandon", "Carla", "Carmen", "Chris", "Darnell", "Deb", "DeShawn", "Diane", "Elena", "Ellie", "Eric", "Faith", "Grace", "Hannah", "Jada", "Jamal", "James", "Jasmine", "Jen", "Joe", "Jordan", "Juan", "Karen", "Kendra", "Kim", "Kyle", "Latoya", "Lauren", "Leo", "Linda", "Luis", "Maria", "Mark", "Maya", "Mike", "Monique", "Nadia", "Nate", "Nia", "Omar", "Pat", "Paula", "Quinn", "Rachel", "Ray", "Robert", "Sara", "Shay", "Sofia", "Terrence", "Tom", "Tony", "Tyra", "Val", "Will", "Yolanda", "Zoe"];
  const LAST = "ABCDEFGHJKLMNOPRSTVW";
  const NOTES = ["", "", "", "", "Side door", "Ring twice", "Apartment 4B", "Hand it to me, please", "Porch, behind the chair"];
  const HOODS = Object.keys(AREAS);
  const mkAddr = hood => int(100, 3999) + " " + pick(STREETS[AREAS[hood]] || STREETS.Downtown);
  const mkPerson = (extra) => {
    const hood = pick(HOODS);
    return Object.assign({ id: "p" + Math.floor(R() * 1e9).toString(36), name: pick(FIRST) + " " + LAST[int(0, LAST.length - 1)] + ".", phone: "423-555-" + String(int(1000, 9999)), hood, addr: mkAddr(hood), note: pick(NOTES), roles: ["customer"], pay: { snap: R() < 0.3, card: "Visa ending " + int(1000, 9999) } }, extra || {});
  };

  const people = [
    { id: "nikki", name: "Nikki L.", roles: ["admin"], phone: "423-555-0100", hood: "Southside", addr: "", note: "", demo: "Runs the co-op" },
    { id: "dana", name: "Dana P.", roles: ["vendor"], vid: "lowgap", phone: "423-555-0131", hood: "", addr: "", note: "", demo: "Low Gap Farm" },
    { id: "andre", name: "Andre J.", roles: ["driver"], phone: "423-555-0122", hood: "East Lake", addr: "", note: "", driver: { area: "East Lake", weeks: DRIVE_WEEKS.slice() }, demo: "Drives on Fridays" },
    { id: "tasha", name: "Tasha W.", roles: ["driver"], phone: "423-555-0123", hood: "North Shore", addr: "", note: "", driver: { area: "North", weeks: DRIVE_WEEKS.filter((w, i) => i !== 3) } },
    { id: "jo", name: "Jo B.", roles: ["driver"], phone: "423-555-0124", hood: "St. Elmo", addr: "", note: "", driver: { area: "Downtown", weeks: [DRIVE_WEEKS[0], DRIVE_WEEKS[2], DRIVE_WEEKS[4]] } },
    { id: "marcus", name: "Marcus T.", roles: ["driver"], phone: "423-555-0125", hood: "Brainerd", addr: "", note: "", driver: { area: "Brainerd", weeks: [DRIVE_WEEKS[1], DRIVE_WEEKS[3], DRIVE_WEEKS[5]] } },
    { id: "keisha", name: "Keisha M.", roles: ["customer"], phone: "423-555-0218", hood: "East Lake", addr: "2817 Bennett Ave", note: "Leave on the porch. The dog is friendly.",
      pay: { snap: true, card: "Visa ending 4242" }, owner: { no: 218, share: "200", paid: 200, joined: "2025-03-14" },
      box: { active: true, cadence: "weekly", get: { type: "delivery" }, items: [{ pid: "collards", qty: 2 }, { pid: "sweetpot", qty: 1 }, { pid: "eggs", qty: 1 }, { pid: "bread", qty: 1 }], start: "2026-11-01", skips: [] },
      demo: "Owner with a weekly box" },
    { id: "sam", name: "Sam R.", roles: ["customer"], phone: "423-555-0391", hood: "North Shore", addr: "412 Frazier Ave", note: "", pay: { snap: false, card: "Visa ending 1881" }, demo: "Shops here, not an owner yet" }
  ];

  /* 312 owners. Keisha is #218. */
  const start = new Date(2023, 7, 1).getTime(), span = new Date(2026, 11, 3).getTime() - start;
  for (let no = 1; no <= 312; no++) {
    if (no === 218) continue;
    const x = R();
    const share = x < 0.74 ? "200" : x < 0.93 ? "20" : (R() < 0.5 ? "plan40" : "plan20");
    const paid = share === "200" ? 200 : share === "20" ? 20 : share === "plan40" ? 40 * int(1, 3) : 20 * int(1, 3);
    const j = new Date(start + span * (no - 1) / 311);
    const joined = j.getFullYear() + "-" + String(j.getMonth() + 1).padStart(2, "0") + "-" + String(j.getDate()).padStart(2, "0");
    const p = mkPerson({ owner: { no, share, paid, joined } });
    if (no === 312) { p.name = "Tamika R."; p.hood = "Highland Park"; p.addr = mkAddr("Highland Park"); p.owner.share = "20"; p.owner.paid = 20; p.owner.joined = "2026-12-04"; }
    people.push(p);
  }
  for (let i = 0; i < 45; i++) people.push(mkPerson());

  /* Boxes */
  const shopIds = ["collards", "kale", "sweetpot", "squash", "eggs", "milk", "butter", "beef", "bread", "rolls", "apples", "cider"];
  const pool = people.filter(p => p.roles.includes("customer") && !p.demo);
  const boxPeople = [];
  while (boxPeople.length < 14) { const p = pick(pool); if (!boxPeople.includes(p)) boxPeople.push(p); }
  boxPeople.forEach(p => {
    const items = [];
    const n = int(3, 4);
    while (items.length < n) { const id = pick(shopIds); if (!items.some(i => i.pid === id)) items.push({ pid: id, qty: int(1, 2) }); }
    const r = R();
    const get = r < 0.5 ? { type: "delivery" } : { type: "pickup", spot: pick(settings.spots).id };
    p.box = { active: true, cadence: R() < 0.7 ? "weekly" : "biweekly", get, items, start: R() < 0.5 ? "2026-11-01" : "2026-11-08", skips: [] };
  });

  /* Orders */
  const orders = [];
  let nextNo = 1101;
  const sold = {};
  const priceFor = (prod, who) => who.owner ? Math.round(prod.price * (100 - settings.ownerDiscount)) / 100 : prod.price;
  const addOrder = (who, items, get, source, week, status) => {
    const o = {
      id: "o" + nextNo, no: nextNo++, week, pid: who.id,
      items: items.map(i => { const pr = prodById(i.pid); return { pid: i.pid, qty: i.qty, price: priceFor(pr, who), reg: pr.price }; }),
      get, pay: who.pay && who.pay.snap ? "snap" : "card", fee: get.type === "delivery" ? settings.deliveryFee : 0, roundup: 0,
      source, status, created: Date.now()
    };
    if (week === WEEK) o.items.forEach(i => { sold[i.pid] = (sold[i.pid] || 0) + i.qty; });
    orders.push(o);
    return o;
  };

  /* Keisha's and Sam's past orders */
  ["2026-11-15", "2026-11-22", "2026-11-29"].forEach(w => addOrder(people.find(p => p.id === "keisha"), [{ pid: "collards", qty: 2 }, { pid: "sweetpot", qty: 1 }, { pid: "eggs", qty: 1 }, { pid: "bread", qty: 1 }], { type: "delivery" }, "box", w, "done"));
  addOrder(people.find(p => p.id === "sam"), [{ pid: "apples", qty: 1 }, { pid: "bread", qty: 1 }], { type: "pickup", spot: "southside" }, "online", "2026-11-29", "done");

  /* This week's boxes */
  const due = (p) => {
    if (!p.box || !p.box.active) return false;
    if (p.box.cadence !== "biweekly") return true;
    const diff = Math.round((new Date(2026, 11, 6) - new Date(p.box.start.replace(/-/g, "/"))) / (7 * 864e5));
    return diff % 2 === 0;
  };
  people.filter(due).forEach(p => addOrder(p, p.box.items.map(i => ({ ...i })), { ...p.box.get }, "box", WEEK, "placed"));

  /* This week's online orders */
  const online = ["collards", "kale", "sweetpot", "squash", "eggs", "duckeggs", "milk", "butter", "beef", "roast", "bread", "rolls", "apples", "cider"];
  for (let k = 0; k < 52; k++) {
    const who = pick(pool);
    if (orders.some(o => o.week === WEEK && o.pid === who.id)) continue;
    const items = [];
    const n = int(2, 5);
    for (let t = 0; t < n * 3 && items.length < n; t++) {
      const id = pick(online), pr = prodById(id), q = int(1, 2);
      if (items.some(i => i.pid === id)) continue;
      if ((sold[id] || 0) + q > pr.avail - 2) continue;
      items.push({ pid: id, qty: q });
      sold[id] = (sold[id] || 0) + q;
    }
    items.forEach(i => { sold[i.pid] -= i.qty; });
    if (!items.length) continue;
    const r = R();
    const get = r < 0.3 ? { type: "delivery" } : r < 0.7 ? { type: "pickup", spot: "southside" } : r < 0.88 ? { type: "pickup", spot: "eastlake" } : { type: "pickup", spot: "popup" };
    addOrder(who, items, get, "online", WEEK, "placed");
  }

  /* Past payouts and weekly history */
  const PAST = { "2026-11-29": [462, 486, 544, 521, 498, 412, 297, 110], "2026-11-22": [431, 452, 498, 466, 470, 388, 0, 96], "2026-11-15": [402, 410, 455, 430, 441, 352, 0, 0] };
  const VORDER = ["lowgap", "ruths", "twocreeks", "cumberland", "coldspring", "highpoint", "beeline", "laurel"];
  const payouts = [];
  Object.keys(PAST).forEach(w => PAST[w].forEach((sum, i) => { if (sum) payouts.push({ week: w, vid: VORDER[i], sold: sum, payout: Math.round(sum * 80) / 100, status: "paid" }); }));
  const history = [
    { week: "2026-11-29", orders: 74, sales: 3445, snap: 1044, kept: 781, paid: 2664 },
    { week: "2026-11-22", orders: 69, sales: 3188, snap: 961, kept: 702, paid: 2481 },
    { week: "2026-11-15", orders: 61, sales: 2904, snap: 870, kept: 655, paid: 2232 }
  ];

  const storage = [
    { id: "walkin", name: "Walk-in cooler", lo: 33, hi: 41, rng: "Keep 33 to 41°F", log: [{ t: "Thu 6:05am", temp: 36, by: "NL" }, { t: "Wed 6:10pm", temp: 37, by: "JB" }, { t: "Wed 6:02am", temp: 36, by: "NL" }] },
    { id: "freezer", name: "Chest freezer", lo: -30, hi: 0, rng: "Keep 0°F or colder", log: [{ t: "Thu 6:06am", temp: -2, by: "NL" }, { t: "Wed 6:11pm", temp: -1, by: "JB" }] },
    { id: "reachin", name: "Pop-up reach-in", lo: 33, hi: 41, rng: "Keep 33 to 41°F", log: [{ t: "Sat 8:40am", temp: 38, by: "NL" }, { t: "Sat 12:55pm", temp: 39, by: "EW" }] }
  ];

  return {
    v: SEED_VERSION, session: null, settings, week: { id: WEEK, phase: "open" },
    vendors, products, people, orders, routes: [], payouts, history, storage,
    carts: {}, nextNo, nextOwner: 313
  };
}
