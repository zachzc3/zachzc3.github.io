// Who the candidate is at home: gender, height, orientation, partner, children and pets.
// Family boosts relatability, a connected or media-savvy partner opens new campaign avenues,
// and family headlines can shift public perception. Saved as g.person.
const genders = ["Woman", "Man", "Nonbinary"];
const orientations = ["Straight", "Gay or lesbian", "Bisexual", "Pansexual", "Asexual", "Prefer not to say"];
const statuses = ["Single", "Engaged", "Married", "Divorced", "Widowed"];
const partnerWords = { Married: ["Wife", "Husband", "Spouse"], Engaged: ["Fiancée", "Fiancé", "Partner"] };
const partnerConnections = ["Private citizen", "Local network", "State donor circle", "National power broker"];
const partnerMedia = ["Media-shy", "Warm & steady", "Camera-ready"];
const kidWords = ["Daughter", "Son", "Child"];
const petKinds = ["Dog", "Cat", "Rabbit", "Parrot", "Turtle"];
const firstNames = [
  ["Dana", "Maya", "Elena", "Grace", "Naomi", "Claire", "Ruth", "Sofia", "Leah", "Nora", "Tessa", "June"],
  ["Daniel", "Marcus", "Theo", "Samuel", "Luis", "Owen", "Caleb", "Andre", "Henry", "Isaac", "Miles", "Ben"],
  ["Rowan", "Avery", "Quinn", "Sage", "River", "Emery", "Jules", "Remy", "Ellis", "Wren", "Kai", "Finley"],
];
const petNames = ["Biscuit", "Scout", "Maple", "Senator", "Pepper", "Truman", "Waffles", "Clover", "Ziggy", "Juniper"];
const petCoats = ["#b9793f", "#4a4541", "#e6d3b3", "#8d8f96", "#c9562f"];
const maxKids = 6, maxPets = 4, minParentAge = 18;
const anyOf = (list) => list[Math.floor(Math.random() * list.length)];
const heightLabel = (n) => `${Math.floor(n / 12)}′${n % 12}″`;
const cleanName = (v, fallback) => String(v ?? "").replace(/[^\p{L}\p{M}0-9 .'’-]/gu, "").trim().slice(0, 26) || fallback;
let kin = null,
  lookTouched = false;

function resetFamily() {
  kin = { status: 0, partner: null, kids: [], pets: [] };
  lookTouched = false;
}
const hasPartner = (status) => status === 1 || status === 2;
// Straight and gay candidates get matching partners. Nonbinary people can partner with anyone.
function partnerGenders() {
  const me = $("#gender").selectedIndex, o = $("#orientation").selectedIndex;
  if (me === 2 || o > 1) return [0, 1, 2];
  return o === 0 ? [1 - me, 2] : [me, 2];
}
const freshName = (gender) => {
  const used = [kin.partner?.name, ...kin.kids.map((k) => k.name), $("#who").value.split(" ")[0]];
  return anyOf(firstNames[gender].filter((n) => !used.includes(n)));
};
function randomLookFor(gender) {
  const r = (n) => Math.floor(Math.random() * n);
  const hair = anyOf([[1, 1, 2], [0, 3, 4, 5], [0, 1, 2, 3, 4]][gender]);
  return [r(5), hair, r(4), r(5), +(Math.random() < 0.3), gender === 1 ? r(4) : 0, r(4), gender === 1 ? r(5) : 5, 0, 0, 0, 1];
}
function newPartner(gender, randomTraits = false) {
  return {
    name: freshName(gender),
    gender,
    job: "",
    connections: randomTraits ? anyOf([0, 0, 1, 1, 2, 3]) : 0,
    media: randomTraits ? anyOf([0, 1, 1, 2]) : 1,
    look: randomLookFor(gender),
    inches: [64, 70, 67][gender] + Math.floor(Math.random() * 7) - 3,
  };
}
// Children take each feature from one parent. from[] says which.
function newKid(age) {
  const kind = Math.floor(Math.random() * 2);
  return { name: freshName(kind), kind, age, from: [Math.random() < 0.5, Math.random() < 0.5], look: randomLookFor(kind) };
}
function kidLook(k) {
  const mine = appearance(), other = kin.partner?.look || mine, look = k.look.slice();
  look[0] = (k.from[0] ? other : mine)[0];
  look[2] = (k.from[1] ? other : mine)[2];
  look[4] = k.look[4];
  if (look[1] === 5) look[1] = 3; // No receding hair on children.
  look[5] = 0;
  look[7] = 5;
  return look;
}
// Political careers start at the first local race, so look ahead to the presidential run.
const electionAge = () => ($("#branch").hidden ? +$("#age").value : Math.max(35, +$("#age").value + 8));
const kidLimit = () => Math.max(0, electionAge() - minParentAge);
const kidAge = (k) => clamp(Math.trunc(+k.age) || 0, 0, kidLimit());

function homeFields() {
  return pickField("gender", "Gender", genders) +
    `<label>Height<select id=height>${join(Array.from({ length: 27 }, (_, i) => i + 56).map((n) => `<option value=${n} ${n === 66 ? "selected" : ""}>${heightLabel(n)} · ${Math.round(n * 2.54)} cm</option>`))}</select></label>` +
    pickField("orientation", "Sexual orientation", orientations);
}
function familyCard() {
  return `<section class=familyCard id=familyCard><div class=row><div><h2>Your family</h2><p>Family raises voter relatability. A well-connected or media-savvy partner unlocks fundraising, outreach and TV surrogates — while family headlines can test your campaign.</p></div><button type=button class=link onclick="randomFamily()">${dieSvg}Randomize family</button></div><div id=familyPortrait></div><div id=familyForm></div></section>`;
}
function drawFamilyForm(focus) {
  const words = partnerWords[statuses[kin.status]], p = kin.partner, allowed = partnerGenders();
  const face = (kind, i, look, age, name) =>
    `<button type=button class=kinFace title="Change look" aria-label="Change look for ${name}" onclick="reshuffle('${kind}',${i})">${portrait("", age, look)}</button>`;
  const remove = (list, i, name) => `<button type=button class=kinRemove aria-label="Remove ${name}" onclick="dropKin('${list}',${i})">×</button>`;
  $("#familyForm").innerHTML = `<div class=fields><label>Relationship<select id=kinStatus data-kin=status>${options(statuses, kin.status)}</select></label></div>
  ${p ? `<div class=kinRow>${face("partner", 0, p.look, 44, p.name)}<div class=fields>
    <label>${words[p.gender]}<select id=kinPartnerGender data-kin=partnerGender>${join(allowed.map((x) => `<option value=${x} ${x === p.gender ? "selected" : ""}>${words[x]}${x === 2 ? " · Nonbinary" : ""}</option>`))}</select></label>
    <label>Name<input data-kin=partnerName maxlength=26 value="${p.name}"></label>
    <label>Occupation<input data-kin=partnerJob maxlength=26 placeholder="Optional" value="${p.job}"></label>
    <label>Connections<select id=kinPartnerConn data-kin=partnerConn>${options(partnerConnections, p.connections ?? 0)}</select></label>
    <label>Media savvy<select id=kinPartnerMedia data-kin=partnerMedia>${options(partnerMedia, p.media ?? 1)}</select></label></div></div>` : ""}
  <div class=kinHead><h3>Children</h3><button type=button id=addKid onclick="addKid()" ${kin.kids.length >= maxKids ? "disabled" : ""}>+ Add child</button></div>
  ${join(kin.kids.map((k, i) => `<div class=kinRow>${face("kid", i, kidLook(k), 12, k.name)}<div class=fields>
    <label>Name<input data-kin=kidName data-i=${i} maxlength=26 value="${k.name}"></label>
    <label>Relation<select id=kidKind${i} data-kin=kidKind data-i=${i}>${options(kidWords, k.kind)}</select></label>
    <label>Age at the election<input type=number data-kin=kidAge data-i=${i} min=0 max=${kidLimit()} value=${kidAge(k)}></label></div>${remove("kids", i, k.name)}</div>`)) || "<p>No children yet.</p>"}
  <div class=kinHead><h3>Pets</h3><button type=button id=addPet onclick="addPet()" ${kin.pets.length >= maxPets ? "disabled" : ""}>+ Add pet</button></div>
  ${join(kin.pets.map((k, i) => `<div class=kinRow><button type=button class=kinFace title="Change color" aria-label="Change color for ${k.name}" onclick="reshuffle('pet',${i})">${petPicture(k)}</button><div class=fields>
    <label>Name<input data-kin=petName data-i=${i} maxlength=26 value="${k.name}"></label>
    <label>Animal<select id=petKind${i} data-kin=petKind data-i=${i}>${options(petKinds, k.kind)}</select></label></div>${remove("pets", i, k.name)}</div>`)) || "<p>No pets yet.</p>"}`;
  if (focus) $("#" + focus)?.focus({ preventScroll: true });
  refreshFamily();
}
// Updates the picture without touching the form, so typing keeps its place.
function refreshFamily() {
  if (!kin || !$("#familyPortrait")) return;
  document.querySelectorAll("[data-kin=kidAge]").forEach((el) => {
    el.max = kidLimit();
    if (el !== document.activeElement) el.value = kidAge(kin.kids[el.dataset.i]);
  });
  document.querySelectorAll('.kinFace[onclick*="kid"]').forEach((el, i) => (el.innerHTML = portrait("", 12, kidLook(kin.kids[i]))));
  const person = personData();
  $("#familyPortrait").innerHTML =
    groupPortrait(person, electionAge(), appearance(), runYear()) +
    `<p>${familyLine(person, runYear()) || "Just you for now. Add a partner, children or pets below."}</p>` +
    familyTraitBar(person, runYear());
}
function fixPartner(randomTraits = false) {
  if (!hasPartner(kin.status)) kin.partner = null;
  else if (!kin.partner || !partnerGenders().includes(kin.partner.gender))
    kin.partner = newPartner(partnerGenders()[0], randomTraits);
}
// Gender picks a starting look only until the player has styled the candidate.
function changeGender() {
  if (!lookTouched) {
    const start = { 0: [1, 5], 1: [0, 0], 2: [4, 5] }[$("#gender").selectedIndex], look = document.querySelectorAll(".feature");
    look[1].selectedIndex = start[0];
    look[7].selectedIndex = start[1];
    $("#height").value = [66, 70, 68][$("#gender").selectedIndex];
  }
  fixPartner();
  drawFamilyForm();
}
function familyInput(event) {
  const { kin: field, i } = event.target.dataset, v = event.target.value;
  if (!field) return;
  if (field === "partnerName") kin.partner.name = cleanName(v, "Partner");
  if (field === "partnerJob") kin.partner.job = cleanName(v, "");
  if (field === "kidName") kin.kids[i].name = cleanName(v, "Child");
  if (field === "kidAge") kin.kids[i].age = v;
  if (field === "petName") kin.pets[i].name = cleanName(v, "Pet");
  if (event.target.tagName === "INPUT") return refreshFamily();
  if (field === "status") { kin.status = +event.target.selectedIndex; fixPartner(); }
  if (field === "partnerGender")
    kin.partner = {
      ...newPartner(+v),
      job: kin.partner.job,
      connections: kin.partner.connections ?? 0,
      media: kin.partner.media ?? 1,
    };
  if (field === "partnerConn") kin.partner.connections = +event.target.selectedIndex;
  if (field === "partnerMedia") kin.partner.media = +event.target.selectedIndex;
  if (field === "kidKind") {
    const k = kin.kids[i], kind = event.target.selectedIndex;
    if (firstNames.flat().includes(k.name)) k.name = freshName(kind);
    k.kind = kind;
    k.look = randomLookFor(kind);
  }
  if (field === "petKind") kin.pets[i].kind = event.target.selectedIndex;
  drawFamilyForm(event.target.id);
  if (typeof previewCandidate === "function") previewCandidate();
}
function addKid() {
  if (kin.kids.length >= maxKids) return;
  kin.kids.push(newKid(Math.min(kidLimit(), 4 + Math.floor(Math.random() * 13))));
  drawFamilyForm("addKid");
  if (typeof previewCandidate === "function") previewCandidate();
}
function addPet() {
  if (kin.pets.length >= maxPets) return;
  const used = kin.pets.map((p) => p.name);
  kin.pets.push({ name: anyOf(petNames.filter((n) => !used.includes(n))), kind: Math.floor(Math.random() * 2), coat: Math.floor(Math.random() * petCoats.length) });
  drawFamilyForm("addPet");
  if (typeof previewCandidate === "function") previewCandidate();
}
function dropKin(list, i) {
  kin[list].splice(i, 1);
  drawFamilyForm(list === "kids" ? "addKid" : "addPet");
  if (typeof previewCandidate === "function") previewCandidate();
}
function reshuffle(kind, i) {
  if (kind === "partner") kin.partner.look = randomLookFor(kin.partner.gender);
  if (kind === "kid") Object.assign(kin.kids[i], { from: [Math.random() < 0.5, Math.random() < 0.5], look: randomLookFor(kin.kids[i].kind) });
  if (kind === "pet") kin.pets[i].coat = (kin.pets[i].coat + 1) % petCoats.length;
  drawFamilyForm();
}
function randomFamily() {
  kin = { status: anyOf([0, 1, 2, 2, 2, 3, 4]), partner: null, kids: [], pets: [] };
  fixPartner(true);
  for (let n = Math.floor(Math.random() * 4); n > 0; n--) kin.kids.push(newKid(Math.floor(Math.random() * (Math.min(24, kidLimit()) + 1))));
  for (let n = Math.floor(Math.random() * 3); n > 0; n--) addPet();
  drawFamilyForm();
  if (typeof previewCandidate === "function") previewCandidate();
}
// Birth years, not ages, are saved so children grow up between elections.
function personData() {
  if (!kin) return null;
  return {
    gender: $("#gender").selectedIndex, inches: +$("#height").value, orientation: $("#orientation").selectedIndex, status: kin.status,
    partner: kin.partner && {
      ...kin.partner,
      connections: kin.partner.connections ?? 0,
      media: kin.partner.media ?? 1,
      look: kin.partner.look.slice(),
    },
    kids: kin.kids.map((k) => ({ name: k.name, kind: k.kind, born: runYear() - kidAge(k), look: kidLook(k) })),
    pets: kin.pets.map((p) => ({ ...p })),
  };
}

const countWord = (n) => ["no", "one", "two", "three", "four", "five", "six"][n] || n;
const listNames = (a) => (a.length < 3 ? a.join(" and ") : a.slice(0, -1).join(", ") + " and " + a.at(-1));
const bornBy = (person, year) => person.kids.filter((k) => k.born <= year);
const partnerWord = (person) => partnerWords[statuses[person.status]]?.[person.partner?.gender].toLowerCase();
function familyLine(person, year) {
  if (!person) return "";
  const kids = bornBy(person, year), lines = [];
  if (person.partner) lines.push(`${statuses[person.status]} to ${person.partner.name}${person.partner.job ? ", " + person.partner.job : ""}`);
  else if (person.status) lines.push(statuses[person.status]);
  if (kids.length) lines.push(`${countWord(kids.length)[0].toUpperCase() + countWord(kids.length).slice(1)} ${kids.length === 1 ? "child" : "children"}: ${listNames(kids.map((k) => `${k.name} (${year - k.born || "newborn"})`))}`);
  if (person.pets.length) lines.push(`${person.pets.length === 1 ? "Pet" : "Pets"}: ${listNames(person.pets.map((p) => `${p.name} the ${petKinds[p.kind].toLowerCase()}`))}`);
  return lines.join(" · ");
}
// "wife Dana, two children and Biscuit the dog", or "" with nobody at home.
function company(person, year) {
  if (!person) return "";
  const kids = bornBy(person, year).length;
  return listNames([
    person.partner && `${partnerWord(person)} ${person.partner.name}`,
    kids && `${countWord(kids)} ${kids === 1 ? "child" : "children"}`,
    ...person.pets.map((p) => `${p.name} the ${petKinds[p.kind].toLowerCase()}`),
  ].filter(Boolean));
}
const yearNow = () => g.year - g.age + currentAge();
function homeLife(d = g.person, age = currentAge(), look = g.look, year = yearNow()) {
  if (!d) return "";
  return `<section class=homeLife><h3>At home</h3>${d.partner || bornBy(d, year).length || d.pets.length ? groupPortrait(d, age, look, year) : ""}<p>${[genders[d.gender], heightLabel(d.inches), d.orientation === 5 ? "" : orientations[d.orientation]].filter(Boolean).join(" · ")}</p>${familyLine(d, year) ? `<p>${familyLine(d, year)}</p>` : ""}${familyTraitBar(d, year)}</section>`;
}

// Family relatability, spouse network/media perks, surrogate actions, and trail events.
function familyRelatability(person, year = g?.year ?? runYear()) {
  if (!person) return 0;
  const kids = bornBy(person, year).length;
  const pets = person.pets?.length || 0;
  return (person.partner ? 4 : 0) + Math.min(9, kids * 3) + Math.min(4, pets * 2);
}
function spouseCashBonus(person, year = g?.year ?? runYear()) {
  const conn = person?.partner?.connections ?? 0;
  if (conn === 2) return scaleCash(400, year);
  if (conn === 3) return scaleCash(1000, year);
  return 0;
}
function familySupport(person, year = g?.year ?? 2028) {
  return familyRelatability(person, year) * 0.0005 + (g?.familyShift || 0);
}
function familyTraitBar(person, year) {
  if (!person) return "";
  const rel = familyRelatability(person, year);
  const pills = [];
  if (rel > 0) pills.push(`<em class=good>Relatability +${rel} (+${(rel * 0.05).toFixed(2).replace(/0$/, "")} pts)</em>`);
  if (person.partner) {
    const conn = person.partner.connections ?? 0;
    const med = person.partner.media ?? 1;
    const cash = spouseCashBonus(person, year);
    pills.push(
      `<em class="${conn >= 1 ? "good" : ""}">Connections: ${partnerConnections[conn]}${cash ? " (+" + money(cash) + ")" : conn === 1 ? " (+0.5 home pts)" : ""}</em>`,
    );
    pills.push(`<em class="${med === 2 ? "good" : med === 0 ? "bad" : ""}">Media: ${partnerMedia[med]}</em>`);
  }
  return pills.length ? `<div class="tags familyTraits">${pills.join("")}</div>` : "";
}

// In-game spouse surrogate avenues (rendered in Newsroom).
function spouseSection() {
  const p = g.person?.partner;
  if (!p || g.done) return "";
  const conn = p.connections ?? 0;
  const med = p.media ?? 1;
  const used = g.spouseTurn === g.t || !g.ap || g.watch;
  const s = states[stateIndex];
  const tvNote =
    med === 2
      ? "+3 momentum · +1.5 pts in " + s.code
      : med === 1
        ? "+2 momentum · +0.8 pts in " + s.code
        : "+1 momentum or viral gaffe risk";
  const salonAmt = genCash([0, 350, 750, 1300][conn], conn >= 2 ? 4 : 3);
  const btns = [
    button(
      portrait("", currentAge(), p.look) +
        `<span><b>${p.name} on national TV</b><br><small>${partnerMedia[med]} · ${tvNote}</small></span>`,
      "spouseAction(0)",
      used,
    ),
  ];
  if (conn >= 1) {
    btns.push(
      button(
        portrait("", currentAge(), p.look) +
          `<span><b>${p.name}’s donor salon</b><br><small>${partnerConnections[conn]} · +${money(salonAmt)}${conn === 1 ? " · +1.5 pts in " + s.code : " · +1 momentum"}</small></span>`,
        "spouseAction(1)",
        used,
      ),
    );
  }
  if (conn >= 2) {
    btns.push(
      button(
        portrait("", currentAge(), p.look) +
          `<span><b>${p.name}’s backchannel outreach</b><br><small>Warms ${s.code} officials${conn === 3 && !general() ? " & rival rapport" : ""} · +1.2 pts</small></span>`,
        "spouseAction(2)",
        used,
      ),
    );
  }
  return `<hr><h3>Partner on the trail · ${p.name}</h3><p>One action per turn. ${partnerConnections[conn]} · ${partnerMedia[med]}.</p><div class=interviewGrid>${btns.join("")}</div>`;
}
function spouseAction(kind) {
  const p = g.person?.partner;
  if (!p || g.done || g.watch || !g.ap || g.spouseTurn === g.t) return;
  const conn = p.connections ?? 0;
  const med = p.media ?? 1;
  if ((kind === 1 && conn < 1) || (kind === 2 && conn < 2)) return;
  const s = states[stateIndex];
  g.ap--;
  g.spouseTurn = g.t;
  let note = "";
  if (kind === 0) {
    if (med === 2) {
      g.m += 3;
      g.boost[s.code] = (g.boost[s.code] || 0) + 0.015;
      note = `${p.name} shines on morning TV · +3 momentum and +1.5 pts in ${s.code}`;
    } else if (med === 1) {
      g.m += 2;
      g.boost[s.code] = (g.boost[s.code] || 0) + 0.008;
      note = `${p.name} delivers a warm TV interview · +2 momentum and +0.8 pts in ${s.code}`;
    } else if (Math.random() < 0.6) {
      g.m += 1;
      note = `${p.name} gives a candid, unscripted TV interview · +1 momentum`;
    } else {
      g.m -= 1;
      note = `${p.name} stumbles over a live-TV question · −1 momentum`;
    }
  } else if (kind === 1) {
    const raised = genCash([0, 350, 750, 1300][conn], conn >= 2 ? 4 : 3);
    g.cash += raised;
    if (conn === 1) {
      g.boost[s.code] = (g.boost[s.code] || 0) + 0.015;
      note = `${p.name} hosts a community fundraiser in ${s.code} · +${money(raised)} and +1.5 pts`;
    } else {
      g.m += 1;
      if (conn === 3) {
        const target = g.offices[stateIndex]?.find((o) => !o.you && !o.backing && (general() || o.party === (g.p ? "R" : "D")));
        if (target) target.contact = Math.min(3, (target.contact || 0) + 1);
      }
      note = `${p.name}’s donor salon raises ${money(raised)} and +1 momentum`;
    }
  } else if (kind === 2) {
    g.boost[s.code] = (g.boost[s.code] || 0) + 0.012;
    let warmed = 0;
    for (const o of g.offices[stateIndex] || []) {
      if (!o.you && !o.backing && (general() || o.party === (g.p ? "R" : "D")) && warmed < 2) {
        o.contact = Math.min(3, (o.contact || 0) + 1);
        warmed++;
      }
    }
    if (conn === 3 && !general()) {
      const rival = g.people.find((q) => q.active);
      if (rival) rival.relation++;
    }
    note = `${p.name} works backchannels in ${s.code} · +1.2 pts${warmed ? " and warmer ties with local officials" : ""}`;
  }
  g.clips.unshift([dates[g.t], "Family surrogate", note]);
  g.history.push(g.year + " · " + note);
  render();
  newsroom();
}

// Dynamic family trail events (crises & heartwarming moments) using your real family members.
function buildFamilyPool() {
  const d = g.person;
  if (!d) return [];
  const kids = bornBy(d, g.year).map((k) => ({ ...k, age: g.year - k.born }));
  const youngAdult = kids.find((k) => k.age >= 16 && k.age <= 29);
  const teenOrAdult = kids.find((k) => k.age >= 15 && k.age <= 35);
  const youngKid = kids.find((k) => k.age >= 1 && k.age <= 12);
  const partner = d.partner;
  const conn = partner?.connections ?? 0;
  const med = partner?.media ?? 1;
  const pet = d.pets?.[0];
  const st = states[stateIndex]?.name || "the trail";
  const pool = [];

  if (youngAdult && !g.familyShield) {
    const label = youngAdult.age < 21 ? "underage DUI stop" : "late-night DUI stop";
    pool.push({
      id: "kidDui",
      kicker: "Family headline",
      title: `${youngAdult.name} cited in ${label}`,
      story: `${youngAdult.name} (${youngAdult.age}) was pulled over and cited for DUI outside a college town. Cable networks are looping the story ahead of ${st}.`,
      hit: -2,
      options: [
        { label: "Address it candidly & ask for privacy", note: "Free · recover +1 momentum, contain fallout", ap: 0, act: "privacy" },
        { label: "Hit back at the press · 1 action", note: "High variance · +3 momentum or −1 & perception hit", ap: 1, act: "fight" },
        ...(partner ? [{ label: `Send ${partner.name} for a sit-down interview · 1 action`, note: `${partnerMedia[med]} · stronger media skill turns the story around`, ap: 1, act: "partnerDefend" }] : []),
      ],
    });
  }
  if (teenOrAdult && !g.familyShield) {
    pool.push({
      id: "kidPost",
      kicker: "Family headline",
      title: `${teenOrAdult.name}’s old social media posts resurface`,
      story: `Opposition trackers dug up sharp remarks from ${teenOrAdult.name}’s old social account, prompting awkward questions on the trail.`,
      hit: -1,
      options: [
        { label: "Offer a brief apology & move on", note: "Free · steady response, recover +1 momentum", ap: 0, act: "privacy" },
        { label: "Call it a cheap shot at your family · 1 action", note: "High variance · rallies base or drags on", ap: 1, act: "fight" },
        ...(partner ? [{ label: `Have ${partner.name} smooth it over on TV · 1 action`, note: `${partnerMedia[med]}`, ap: 1, act: "partnerDefend" }] : []),
      ],
    });
  }
  if (partner && conn >= 2) {
    const tie = partner.job ? `${partner.job.toLowerCase()} ties` : "donor network";
    pool.push({
      id: "spouseTies",
      kicker: "Press scrutiny",
      title: `Reporters scrutinize ${partner.name}’s ${tie}`,
      story: `A national profile questions whether ${partner.name}’s ${partnerConnections[conn].toLowerCase()} creates conflicts of interest for your campaign.`,
      hit: -2,
      options: [
        { label: "Release full client & donor disclosures", note: "Free · recover +1 momentum and +0.5 pts public trust", ap: 0, act: "disclose" },
        { label: `Defend ${partner.name}’s independent career · 1 action`, note: `Uses ${partner.name}’s media savvy (${partnerMedia[med]})`, ap: 1, act: "partnerDefend" },
        { label: `Pause joint fundraisers · −${money(scaleCash(250))}`, note: "Clears the story cleanly (+2 momentum)", ap: 0, cash: scaleCash(250), act: "pauseFund" },
      ],
    });
  }
  if (partner && med === 0) {
    pool.push({
      id: "spouseMic",
      kicker: "Hot-mic clip",
      title: `${partner.name}’s unguarded diner remark goes viral`,
      story: `A local camera caught ${partner.name} speaking bluntly off the cuff at a coffee shop in ${st}.`,
      hit: -1,
      options: [
        { label: "Laugh it off as refreshing honesty", note: "Free · +2 momentum and +0.4 pts relatability", ap: 0, act: "laugh" },
        { label: "Issue a careful staff clarification", note: "Free · cools the clip down (+0 momentum)", ap: 0, act: "clarify" },
      ],
    });
  }
  if (pet) {
    const kind = petKinds[pet.kind].toLowerCase();
    pool.push({
      id: "petViral",
      kicker: "Viral trail moment",
      title: `${pet.name} the ${kind} steals the spotlight in ${st}`,
      story: `A candid photo of ${pet.name} greeting voters beside the campaign bus is trending nationwide.`,
      hit: 0,
      options: [
        { label: "Lean in with a playful social post", note: "Free · +2 momentum and +0.5 pts relatability", ap: 0, act: "warmth" },
        { label: "Pivot the attention back to your message", note: "Free · +1 momentum and +1 pt in " + states[stateIndex].code, ap: 0, act: "stateWarmth" },
      ],
    });
  }
  if (youngKid) {
    pool.push({
      id: "kidStage",
      kicker: "Campaign trail moment",
      title: `${youngKid.name} charms the rally crowd in ${st}`,
      story: `${youngKid.name} (${youngKid.age}) waved from the podium after your speech, drawing warm coverage on local evening news.`,
      hit: 0,
      options: [
        { label: "Share a candid family moment", note: "Free · +2 momentum and +0.5 pts relatability", ap: 0, act: "warmth" },
        { label: "Keep kids mostly off camera", note: "Free · +1 momentum and shields family from future press intrusion", ap: 0, act: "shield" },
      ],
    });
  }
  if (partner && med >= 1) {
    const adCost = genCash(120, 2);
    pool.push({
      id: "spouseSpeech",
      kicker: "Surrogate spotlight",
      title: `${partner.name}’s speech in ${st} draws rave reviews`,
      story: `Voters and reporters alike praised ${partner.name}’s energetic introduction at your evening town hall.`,
      hit: 0,
      options: [
        { label: `Cut it into a statewide ad · ${money(adCost)}`, note: "+2 momentum and +2.5 pts in " + states[stateIndex].code, ap: 0, cash: adCost, act: "cutAd" },
        { label: "Ride the earned media coverage", note: "Free · +2 momentum", ap: 0, act: "earned" },
      ],
    });
  }
  return pool;
}
function rollFamilyEvent() {
  g.familyEvent = null;
  if (!g.person || g.done || g.t < 2 || g.t >= 18) return;
  g.familySeen ??= [];
  if (g.familySeen.length >= 3) return;
  const pool = buildFamilyPool().filter((e) => !g.familySeen.includes(e.id));
  if (!pool.length) return;
  if (Math.random() > 0.34) return;
  const pick = pool[Math.floor(Math.random() * pool.length)];
  g.familySeen.push(pick.id);
  if (pick.hit) g.m = clamp(g.m + pick.hit, -12, 14);
  g.familyEvent = pick;
  g.clips.unshift([dates[g.t], pick.kicker, pick.title + (pick.hit ? ` (${pick.hit} momentum)` : "")]);
  g.news.push(pick.title);
}
function familyAlert() {
  const e = g.familyEvent;
  if (!e || g.done) return "";
  return `<section class="pad invitation familyAlert"><small>${e.kicker}${e.hit ? ` · ${e.hit} momentum` : ""}</small><h3>${e.title}</h3><p>${e.story}</p><div class=tools>${join(
    e.options.map((opt, idx) =>
      button(
        opt.label + (opt.note ? ` — ${opt.note}` : ""),
        `answerFamilyEvent(${idx})`,
        g.watch || (opt.ap && g.ap < opt.ap) || (opt.cash && g.cash < opt.cash),
      ),
    ),
  )}</div></section>`;
}
function answerFamilyEvent(idx) {
  const e = g.familyEvent;
  if (!e || g.done || g.watch) return;
  const opt = e.options[idx];
  if (!opt || (opt.ap && g.ap < opt.ap) || (opt.cash && g.cash < opt.cash)) return;
  if (opt.ap) g.ap -= opt.ap;
  if (opt.cash) g.cash -= opt.cash;
  const s = states[stateIndex];
  const med = g.person?.partner?.media ?? 1;
  let log = "";
  switch (opt.act) {
    case "privacy":
      g.m += 1;
      log = `${g.name} addresses "${e.title}" candidly · +1 momentum`;
      break;
    case "fight":
      if (Math.random() < 0.55) {
        g.m += 3;
        log = `${g.name} pushes back on press coverage · voters rally (+3 momentum)`;
      } else {
        g.m -= 1;
        g.familyShift = clamp((g.familyShift || 0) - 0.005, -0.02, 0.02);
        log = `Press clash over "${e.title}" keeps the story alive · −1 momentum, −0.5 pts perception`;
      }
      break;
    case "partnerDefend":
      if (med === 2) {
        g.m += 3;
        g.familyShift = clamp((g.familyShift || 0) + 0.005, -0.02, 0.02);
        log = `${g.person.partner.name}’s poised interview flips the narrative · +3 momentum, +0.5 pts perception`;
      } else if (med === 1) {
        g.m += 2;
        log = `${g.person.partner.name} calms the storm in a warm TV sit-down · +2 momentum`;
      } else if (Math.random() < 0.6) {
        g.m += 1;
        log = `${g.person.partner.name} makes a quiet appeal for fairness · +1 momentum`;
      } else {
        g.m -= 1;
        log = `${g.person.partner.name}’s tense interview draws fresh headlines · −1 momentum`;
      }
      break;
    case "disclose":
      g.m += 1;
      g.familyShift = clamp((g.familyShift || 0) + 0.005, -0.02, 0.02);
      log = `Full disclosures released on ${g.person.partner.name}’s network · +1 momentum, +0.5 pts trust`;
      break;
    case "pauseFund":
      g.m += 2;
      log = `Paused joint fundraisers to clear ethics questions · +2 momentum`;
      break;
    case "laugh":
      g.m += 2;
      g.familyShift = clamp((g.familyShift || 0) + 0.004, -0.02, 0.02);
      log = `${g.name} laughs off ${g.person.partner.name}’s viral clip · +2 momentum, +0.4 pts relatability`;
      break;
    case "clarify":
      log = `Campaign issues brief clarification on ${g.person.partner.name}’s remark`;
      break;
    case "warmth":
      g.m += 2;
      g.familyShift = clamp((g.familyShift || 0) + 0.005, -0.02, 0.02);
      log = `${e.title} boosts public warmth · +2 momentum, +0.5 pts relatability`;
      break;
    case "stateWarmth":
      g.m += 1;
      g.boost[s.code] = (g.boost[s.code] || 0) + 0.01;
      log = `${e.title} · +1 momentum and +1 pt in ${s.code}`;
      break;
    case "shield":
      g.m += 1;
      g.familyShield = true;
      log = `${g.name} keeps children out of the spotlight · +1 momentum`;
      break;
    case "cutAd":
      g.m += 2;
      g.boost[s.code] = (g.boost[s.code] || 0) + 0.025;
      log = `${g.person.partner.name}’s speech turns into a hit ${s.code} TV spot · +2 momentum, +2.5 pts`;
      break;
    case "earned":
      g.m += 2;
      log = `${g.person.partner.name}’s speech dominates local coverage · +2 momentum`;
      break;
  }
  g.familyEvent = null;
  if (log) {
    g.clips.unshift([dates[g.t], "Family desk", log]);
    g.history.push(g.year + " · " + log);
  }
  render();
  if (dialog.open) newsroom();
}

const kidInches = (age) => (age >= 17 ? 67 : age < 1 ? 26 : 30 + age * 2.2);
const kidScale = (age) => (age < 3 ? 0.52 : age < 8 ? 0.64 : age < 13 ? 0.78 : age < 17 ? 0.9 : 1);
// One picture: children on the sides, the couple in the middle, pets in front. Taller people stand higher.
function groupPortrait(person, age, look, year) {
  const kids = bornBy(person, year).map((k) => ({ age: year - k.born, look: k.look, inches: kidInches(year - k.born), scale: kidScale(year - k.born) }));
  const half = Math.ceil(kids.length / 2);
  const row = [
    ...kids.slice(0, half),
    { age, look, inches: person.inches, scale: 1 },
    ...(person.partner ? [{ age, look: person.partner.look, inches: person.partner.inches, scale: 1 }] : []),
    ...kids.slice(half),
  ];
  let x = 0;
  const people = row.map((p) => {
    const w = 220 * p.scale, h = 198 * p.scale, top = Math.max(200 - h, Math.min((82 - p.inches) * 2.6, 200 - h * 0.72));
    const out = { x, top, w, h, src: portrait("", p.age, p.look, true).match(/src="([^"]+)"/)[1], z: p.scale };
    x += w * 0.62;
    return out;
  });
  const petStart = x + 74, width = petStart + person.pets.length * 62 + (person.pets.length ? 12 : 10), view = Math.max(width, 460), shift = (view - width) / 2;
  return `<svg class=groupPortrait viewBox="0 0 ${view} 200" role=img aria-label="Family portrait"><rect width="${view}" height="200" fill="#c9dbe4"/><circle cx="${view / 2}" cy="120" r="${Math.min(170, view * 0.32)}" fill="#fff0cb"/>
    ${join(people.sort((a, b) => b.z - a.z).map((p) => `<image href="${p.src}" x="${p.x + shift}" y="${p.top}" width="${p.w}" height="${p.h}"/>`))}
    ${join(person.pets.map((p, i) => `<svg x="${petStart + shift + i * 62}" y="124" width="70" height="78" viewBox="0 0 64 72">${petArt(p)}</svg>`))}</svg>`;
}
const petPicture = (p) => `<svg class=bust viewBox="-8 -4 80 72" aria-hidden=true><rect x="-8" y="-4" width="80" height="72" fill="#dbe7ea"/>${petArt(p)}</svg>`;
function petArt({ kind, coat }) {
  const c = petCoats[coat % petCoats.length], ink = "#171d32";
  const eyes = `<g fill="${ink}"><circle cx="24" cy="31" r="2.6"/><circle cx="40" cy="31" r="2.6"/></g>`;
  const body = `<path fill="${c}" d="M12 72Q12 46 32 46T52 72Z"/>`;
  const smile = `<path d="M27 41q5 4 10 0" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>`;
  return [
    `${body}<ellipse cx="32" cy="31" rx="19" ry="18" fill="${c}"/><path fill="${ink}" opacity=".5" d="M15 17Q4 20 8 40q8 2 10-9zM49 17q11 3 7 23-8 2-10-9z"/><ellipse cx="32" cy="39" rx="10" ry="8" fill="#fff8e8"/><ellipse cx="32" cy="35.5" rx="3.6" ry="2.7" fill="${ink}"/>${eyes}${smile}<path d="M20 50q12 7 24 0" stroke="#bf3c41" stroke-width="4" fill="none"/>`,
    `${body}<path fill="${c}" d="M14 6l13 9h10l13-9 1 26a19 18 0 0 1-38 0z"/><path fill="#e8a5a0" d="M18 12l6 5-6 5zm28 0-6 5 6 5z"/>${eyes}<path fill="#e8a5a0" d="M29.500 36h5L32 39z"/>${smile}<path d="M18 37H7m11 4-10 3m38-7h11m-11 4 10 3" stroke="${ink}" opacity=".5"/>`,
    `${body}<g fill="${c}"><ellipse cx="24" cy="11" rx="6" ry="17"/><ellipse cx="40" cy="11" rx="6" ry="17"/><circle cx="32" cy="34" r="17"/></g><g fill="#e8a5a0"><ellipse cx="24" cy="11" rx="2.500" ry="11"/><ellipse cx="40" cy="11" rx="2.500" ry="11"/><circle cx="32" cy="37" r="2.200"/></g>${eyes}${smile}`,
    `<path fill="${["#2c8a62", "#285695", "#c79533", "#8d8f96", "#bf3c41"][coat % 5]}" d="M14 72Q8 14 32 14T50 72Z"/><circle cx="25" cy="29" r="7" fill="#fff8e8"/><circle cx="25" cy="29" r="2.800" fill="${ink}"/><path fill="#f0b23f" d="M34 24q15 0 11 17-3-6-11-6z"/><path d="M20 50q6 12 0 22m24-22q-4 12 0 22" stroke="#fff" opacity=".35" stroke-width="3" fill="none"/>`,
    `<path fill="#6f9a5b" d="M44 46q0-16 10-16t8 12q-2 9-12 14z"/><circle cx="55" cy="37" r="2" fill="${ink}"/><path fill="#6f9a5b" d="M8 62h10v9H8zm28 0h10v9H36z"/><path fill="${c}" d="M2 64Q4 34 27 34t25 30Z"/><path d="M17 63l3-15 7-7 8 7 3 15M20 48H7m28 0h12" stroke="#fff8e8" opacity=".5" stroke-width="2" fill="none"/>`,
  ][kind];
}

// Age follows the résumé: schooling, the usual age for the first job, then every year since.
const schoolAge = [18, 20, 22, 24, 25];
const startAge = [42, 42, 38, 24, 34, 34, 45, 45, 28];
// Nobody is made older than this unless the law or their schooling requires it, or the player picks a later start.
const usualAgeLimit = 62;
// The player’s own pick for their age in the first job. null uses the usual age.
let firstJobAge = null;
function resumeAge(career, path, education, year, chosen = null) {
  const school = schoolAge[education] ?? 22;
  if (career) return Math.max(27, school + 4); // At the first local race, eight years before the presidential run.
  if (!path.length) return 46;
  const [job, , from] = path[0], started = startAge[job] ?? school + 3;
  const since = year - from,
    usual = Math.max(Math.min(since + started, usualAgeLimit), since + Math.min(started, school + 3));
  return Math.max(pathMinimum(path, year), Math.min(80, chosen == null ? usual : since + chosen));
}
