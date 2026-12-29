// Who the candidate is at home: gender, height, orientation, partner, children and pets.
// None of it changes votes. It is saved as g.person, which older saves and quick candidates lack.
const genders = ["Woman", "Man", "Nonbinary"];
const orientations = ["Straight", "Gay or lesbian", "Bisexual", "Pansexual", "Asexual", "Prefer not to say"];
const statuses = ["Single", "Engaged", "Married", "Divorced", "Widowed"];
const partnerWords = { Married: ["Wife", "Husband", "Spouse"], Engaged: ["Fiancée", "Fiancé", "Partner"] };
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
function newPartner(gender) {
  return { name: freshName(gender), gender, job: "", look: randomLookFor(gender), inches: [64, 70, 67][gender] + Math.floor(Math.random() * 7) - 3 };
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
  return `<section class=familyCard id=familyCard><div class=row><div><h2>Your family</h2><p>They join you on the trail and in the White House. Family doesn’t affect votes.</p></div><button type=button class=link onclick="randomFamily()">${dieSvg}Randomize family</button></div><div id=familyPortrait></div><div id=familyForm></div></section>`;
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
    <label>Occupation<input data-kin=partnerJob maxlength=26 placeholder="Optional" value="${p.job}"></label></div></div>` : ""}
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
  $("#familyPortrait").innerHTML = groupPortrait(person, electionAge(), appearance(), runYear()) + `<p>${familyLine(person, runYear()) || "Just you for now. Add a partner, children or pets below."}</p>`;
}
function fixPartner() {
  if (!hasPartner(kin.status)) kin.partner = null;
  else if (!kin.partner || !partnerGenders().includes(kin.partner.gender)) kin.partner = newPartner(partnerGenders()[0]);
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
  if (field === "partnerGender") kin.partner = { ...newPartner(+v), job: kin.partner.job };
  if (field === "kidKind") {
    const k = kin.kids[i], kind = event.target.selectedIndex;
    if (firstNames.flat().includes(k.name)) k.name = freshName(kind);
    k.kind = kind;
    k.look = randomLookFor(kind);
  }
  if (field === "petKind") kin.pets[i].kind = event.target.selectedIndex;
  drawFamilyForm(event.target.id);
}
function addKid() {
  if (kin.kids.length >= maxKids) return;
  kin.kids.push(newKid(Math.min(kidLimit(), 4 + Math.floor(Math.random() * 13))));
  drawFamilyForm("addKid");
}
function addPet() {
  if (kin.pets.length >= maxPets) return;
  const used = kin.pets.map((p) => p.name);
  kin.pets.push({ name: anyOf(petNames.filter((n) => !used.includes(n))), kind: Math.floor(Math.random() * 2), coat: Math.floor(Math.random() * petCoats.length) });
  drawFamilyForm("addPet");
}
function dropKin(list, i) {
  kin[list].splice(i, 1);
  drawFamilyForm(list === "kids" ? "addKid" : "addPet");
}
function reshuffle(kind, i) {
  if (kind === "partner") kin.partner.look = randomLookFor(kin.partner.gender);
  if (kind === "kid") Object.assign(kin.kids[i], { from: [Math.random() < 0.5, Math.random() < 0.5], look: randomLookFor(kin.kids[i].kind) });
  if (kind === "pet") kin.pets[i].coat = (kin.pets[i].coat + 1) % petCoats.length;
  drawFamilyForm();
}
function randomFamily() {
  kin = { status: anyOf([0, 1, 2, 2, 2, 3, 4]), partner: null, kids: [], pets: [] };
  fixPartner();
  for (let n = Math.floor(Math.random() * 4); n > 0; n--) kin.kids.push(newKid(Math.floor(Math.random() * (Math.min(24, kidLimit()) + 1))));
  for (let n = Math.floor(Math.random() * 3); n > 0; n--) addPet();
  drawFamilyForm();
}
// Birth years, not ages, are saved so children grow up between elections.
function personData() {
  return {
    gender: $("#gender").selectedIndex, inches: +$("#height").value, orientation: $("#orientation").selectedIndex, status: kin.status,
    partner: kin.partner && { ...kin.partner, look: kin.partner.look.slice() },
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
  return `<section class=homeLife><h3>At home</h3>${d.partner || bornBy(d, year).length || d.pets.length ? groupPortrait(d, age, look, year) : ""}<p>${[genders[d.gender], heightLabel(d.inches), d.orientation === 5 ? "" : orientations[d.orientation]].filter(Boolean).join(" · ")}</p>${familyLine(d, year) ? `<p>${familyLine(d, year)}</p>` : ""}</section>`;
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
function resumeAge(career, path, education, year) {
  const school = schoolAge[education] ?? 22;
  if (career) return Math.max(27, school + 4); // At the first local race, eight years before the presidential run.
  if (!path.length) return 46;
  const [job, , from] = path[0], started = startAge[job] ?? school + 3;
  return Math.max(pathMinimum(path, year), Math.min(80, year - from + started));
}
