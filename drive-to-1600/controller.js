// Controller support. A highlight moves between the buttons on the screen, and A presses the one it's on.
// X and Y use the keyboard shortcuts in basics.js, so a controller can never do something the page doesn't offer.
const padNames = {
  xbox: ["A", "B", "X", "Y", "LB", "RB", "LT", "RT", "View", "Menu"],
  sony: ["✕", "○", "□", "△", "L1", "R1", "L2", "R2", "Create", "Options"],
  // Buttons are numbered by position, and Nintendo swaps the letters.
  nintendo: ["B", "A", "Y", "X", "L", "R", "ZL", "ZR", "−", "+"],
};
const padKind = (id = "") => (/054c|dualsense|dualshock|playstation/i.test(id) ? "sony" : /057e|nintendo|joy-con/i.test(id) ? "nintendo" : "xbox");
const padDirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const pad = { on: false, held: {}, next: {}, id: "", spot: null, last: null, scene: "", map: null, edit: null, frame: 0, time: 0 };

// The closest thing in a direction. Being in line matters more than being near.
function padNearest(from, list, dir) {
  const [dx, dy] = padDirs[dir];
  let best = null,
    least = Infinity;
  for (const x of list) {
    const r = x.rect,
      ahead = dx ? dx * (r.x + r.w / 2 - from.x - from.w / 2) : dy * (r.y + r.h / 2 - from.y - from.h / 2);
    if (ahead < 4) continue;
    const gap = Math.max(0, dx ? (dx > 0 ? r.x - from.x - from.w : from.x - r.x - r.w) : dy > 0 ? r.y - from.y - from.h : from.y - r.y - r.h),
      aside = Math.max(0, dx ? Math.max(r.y - from.y - from.h, from.y - r.y - r.h) : Math.max(r.x - from.x - from.w, from.x - r.x - r.w)),
      off = Math.abs(dx ? r.y + r.h / 2 - from.y - from.h / 2 : r.x + r.w / 2 - from.x - from.w / 2);
    const score = gap + aside * 3 + off * 0.2 + ahead * 0.1;
    if (score < least) [best, least] = [x, score];
  }
  return best;
}
const padRect = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};
const padScope = () => (dialog.open ? dialog : document.querySelector(".hqGroup[open]") || document.body);
function padItems() {
  return [...padScope().querySelectorAll("button,select,input,textarea,summary,a[href],#atlas")]
    .filter((el) => !el.disabled && el.type !== "file" && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden" && !el.closest("#toast:not(.show)"))
    .map((el) => ({ el, rect: padRect(el) }))
    .filter((x) => x.rect.w > 1 && x.rect.h > 1);
}
const padSame = (el) => (el.id ? "#" + el.id : "") + (el.getAttribute("onclick") || el.getAttribute("onchange") || el.textContent.slice(0, 60));

function padFocus(el) {
  pad.map = null;
  pad.spot = el;
  if (el.id === "atlas") {
    pad.map = { i: stateIndex, j: county };
    padShowMap();
  } else {
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  pad.last = { rect: padRect(el), same: padSame(el) };
  padDraw();
}
// Where to start on a new page or window: its main button, or the first one that isn't Close.
function padStart() {
  const items = padItems();
  if (!items.length) return;
  const inDialog = dialog.open,
    find = (css) => items.find((x) => x.el.matches(css));
  const pick = inDialog
    ? find(".warTabs .on") || find("[autofocus],.gold") || items.find((x) => !/^(×|Close)/.test(x.el.textContent.trim()) && !x.el.matches("a")) || items[0]
    : find("main .actions button") || find("main .gold, main .startChoices button") || items.find((x) => x.el.closest("main")) || items[0];
  padFocus(pick.el);
}
// Every move redraws the page, so put the highlight back on the same button, or the closest one left.
function padKeep() {
  const scene = dialog.open ? "window:" + (dialog.querySelector(".warHead") ? "room" : dialog.querySelector("h2")?.textContent) : "page:" + ($("main > *")?.className || "");
  if (scene !== pad.scene) {
    pad.scene = scene;
    pad.edit = null;
    padBar(true);
    return padStart();
  }
  if (pad.spot?.isConnected && !pad.spot.disabled && pad.spot.getClientRects().length && padScope().contains(pad.spot)) {
    if (pad.map || document.activeElement === pad.spot) return;
    return padFocus(pad.spot);
  }
  pad.edit = null;
  const items = padItems(),
    was = pad.last;
  if (!items.length) return;
  if (!was) return padStart();
  const map = pad.map,
    middle = (r) => [r.x + r.w / 2, r.y + r.h / 2],
    [x, y] = middle(was.rect),
    far = (r) => Math.hypot(middle(r)[0] - x, middle(r)[1] - y);
  const next = items.find((n) => padSame(n.el) === was.same) || items.reduce((a, b) => (far(b.rect) < far(a.rect) ? b : a));
  padFocus(next.el);
  if (map && pad.map) {
    pad.map = zoom ? { i: stateIndex, j: Math.max(0, county) } : map;
    padShowMap();
  }
}

// The map moves state by state, or county by county inside a state.
const padPlaces = () => {
  const shapes = [...document.querySelectorAll("#atlas .county")];
  if (zoom) return shapes.map((el) => ({ el, i: +el.dataset.i, j: +el.dataset.j }));
  const seen = new Set();
  return shapes.filter((el) => !seen.has(el.dataset.i) && seen.add(el.dataset.i)).map((el) => ({ el, box: el.closest("#atlas g") || el, i: +el.dataset.i, j: -1 }));
};
function padShowMap() {
  const places = padPlaces(),
    at = places.find((x) => x.i === pad.map.i && (!zoom || x.j === pad.map.j)) || places[0];
  if (!at) return;
  pad.map = { i: at.i, j: at.j, el: at.el, box: at.box || at.el };
  padDraw();
}
function padMapMove(dir) {
  const here = padRect(pad.map.box),
    places = padPlaces().filter((x) => x.el !== pad.map.el),
    next = padNearest(here, places.map((x) => ({ ...x, rect: padRect(x.box || x.el) })), dir);
  if (!next) return false;
  pad.map = { i: next.i, j: next.j };
  padShowMap();
  return true;
}

// After scrolling away, the highlight comes back to something you can see before anything is pressed.
function padReturn() {
  const seen = (r) => r.y + r.h > 0 && r.y < innerHeight,
    r = pad.spot?.isConnected && padRect(pad.map ? pad.map.box : pad.spot);
  if (!r || seen(r)) return false;
  const list = padItems().filter((x) => seen(x.rect)),
    far = (x) => Math.abs(x.rect.y - r.y) + Math.abs(x.rect.x - r.x) * 0.2;
  if (!list.length) return false;
  padFocus(list.reduce((a, b) => (far(b) < far(a) ? b : a)).el);
  return true;
}
function padMove(dir) {
  if (pad.edit) return padEditMove(dir === "up" || dir === "left" ? -1 : 1);
  const el = pad.spot;
  if (!el) return padStart();
  if (padReturn()) return;
  if (pad.map && padMapMove(dir)) return;
  if (el.type === "range" && padDirs[dir][0]) {
    const before = el.value;
    padDirs[dir][0] > 0 ? el.stepUp() : el.stepDown();
    if (el.value !== before) for (const x of ["input", "change"]) el.dispatchEvent(new Event(x, { bubbles: true }));
    return;
  }
  const next = padNearest(padRect(el), padItems().filter((x) => x.el !== el), dir);
  if (next) padFocus(next.el);
  else if (padDirs[dir][1]) padScroll(padDirs[dir][1] * 120);
}
function padScroll(by) {
  let el = pad.spot;
  while (el && !(el.scrollHeight > el.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
  (el || (dialog.open ? dialog.querySelector(".warBody") || dialog : document.scrollingElement)).scrollBy(0, by);
  padDraw();
}

// Lists and numbers: A opens them, up and down change them, A keeps the change and B puts it back.
function padEditMove(step) {
  const { el } = pad.edit;
  if (el.type === "number") step > 0 ? el.stepDown() : el.stepUp();
  else {
    let i = el.selectedIndex;
    do i += step;
    while (el.options[i] && (el.options[i].disabled || el.options[i].hidden));
    if (el.options[i]) el.selectedIndex = i;
  }
  padDraw();
}
function padEditEnd(keep) {
  const { el, was } = pad.edit;
  pad.edit = null;
  if (!keep) el.value = was;
  else if (el.value !== was) for (const x of ["input", "change"]) el.dispatchEvent(new Event(x, { bubbles: true }));
  padBar();
  padDraw();
}
function padPress() {
  if (pad.edit) return padEditEnd(true);
  const el = pad.spot;
  if (!el?.isConnected) return padStart();
  if (padReturn()) return;
  if (pad.map) return pad.map.el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  if (el.matches("select,input[type=number]")) {
    pad.edit = { el, was: el.value };
    padBar();
    return padDraw();
  }
  if (el.matches("input:not([type=checkbox]):not([type=range]),textarea")) return showToast("Use a keyboard to type. On Steam Deck, press Steam + X.");
  // Browsers open the file picker only for a mouse or keyboard.
  if (/importSave\(/.test(el.getAttribute("onclick") || "") && navigator.userActivation && !navigator.userActivation.isActive)
    return modal("Load a file", `<p>Choosing a file needs a mouse or keyboard.</p>${button("Back to saves", "savesDesk()")}`);
  // Sources open beside the game, never in place of it.
  if (el.matches("a[href]")) return void window.open(el.href, "_blank", "noopener");
  el.click();
}
function padBack() {
  if (pad.edit) return padEditEnd(false);
  if (document.querySelector(".hqGroup[open]")) return closeMenus();
  if (dialog.open) return press("dialog [onclick='runConfirm(false)']") || dialog.close();
  press("main .back-map") || press("main #setupBack");
}
const padKey = (key) => pressKey({ key, pad: true, preventDefault() {} });
// LB and RB change tabs in a room. At headquarters they jump to the map and to your actions.
function padShoulder(step) {
  if (dialog.open) return nextRoomTab(step) && (pad.spot = null, padStart());
  const el = document.querySelector(step < 0 ? "main #atlas" : "main .actions button:not(:disabled)");
  if (el) padFocus(el);
}
const padButtons = {
  0: padPress,
  1: padBack,
  2: () => (dialog.open || $("main " + "[onclick='toggleNight()']") == null ? padKey("e") : padKey(" ")),
  3: () => padKey("w"),
  4: () => padShoulder(-1),
  5: () => padShoulder(1),
  6: () => padKey("u"),
  8: () => padKey("m"),
  9: () => (dialog.open ? dialog.close() : gameOptions()),
};
const padHelp = [
  ["Left stick or D-pad", "Move"],
  [0, "Select"],
  [1, "Back or close"],
  [2, "End turn or continue. On election night, pause or resume"],
  [3, "War Room, or the White House as president"],
  [[4, 5], "Change tabs in those rooms. At headquarters, jump to the map or your actions"],
  [6, "Undo your last action"],
  ["Right stick", "Scroll"],
  [8, "Main menu"],
  [9, "Settings"],
];
function padHelpList() {
  const names = padNames[padKind(pad.id)];
  return padHelp.map(([key, what]) => `<kbd>${Array.isArray(key) ? key.map((x) => names[x]).join(" ") : (names[key] ?? key)}</kbd><span>${what}</span>`).join("");
}

// The highlight, the button hints and the open list sit above any window.
function padLayer(id) {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement("div");
    el.id = id;
    el.setAttribute("popover", "manual");
    el.setAttribute("aria-hidden", "true");
    document.body.appendChild(el);
  }
  return el;
}
const padHide = (id) => {
  const el = document.getElementById(id);
  if (el?.matches(":popover-open")) el.hidePopover();
};
function padBar(raise) {
  const bar = padLayer("padBar"),
    names = padNames[padKind(pad.id)],
    has = (css) => [...document.querySelectorAll(css)].some((x) => !x.disabled && x.getClientRects().length),
    hint = (i, what) => `<span><kbd>${names[i]}</kbd>${what}</span>`;
  const room = dialog.open && dialog.querySelector(".warTabs"),
    night = !dialog.open && has("main [onclick='toggleNight()']");
  const html = pad.edit
    ? hint(0, "Keep") + hint(1, "Cancel")
    : [
        hint(0, "Select"),
        dialog.open || document.querySelector(".hqGroup[open]") ? hint(1, "Close") : has("main .back-map, main #setupBack") ? hint(1, "Back") : "",
        room ? hint(4, "") + hint(5, "Tabs") : !dialog.open && has("main > .grid #atlas") ? hint(4, "Map") + (has("main .actions button") ? hint(5, "Actions") : "") : "",
        night ? hint(2, "Pause or resume") : dialog.open ? (has("dialog .gold[onclick]") && !$("dialog [onclick^='runConfirm']") ? hint(2, "Continue") : "") : has($("main .setupScreen") ? setupButton : forwardButton) ? hint(2, has("main [onclick='endTurn()'],main .deskBar") ? "End turn" : "Continue") : "",
        !dialog.open && has("main .warOpen") ? hint(3, "War Room") : !dialog.open && $("main > .oval") ? hint(3, "White House") : "",
        has("#toast.show .toastUndo") ? hint(6, "Undo") : "",
        dialog.open ? "" : hint(9, "Settings"),
      ].join("");
  if (bar.dataset.now !== html) bar.innerHTML = bar.dataset.now = html;
  // A window that opened later would cover them, so put them back on top.
  if (raise) for (const id of ["padRing", "padBar"]) padHide(id);
  for (const id of ["padRing", "padBar"]) if (!padLayer(id).matches(":popover-open")) padLayer(id).showPopover?.();
}
function padDraw() {
  if (!pad.on || !pad.spot) return;
  const ring = padLayer("padRing"),
    r = padRect(pad.map ? pad.map.box : pad.spot);
  Object.assign(ring.style, { left: r.x - 4 + "px", top: r.y - 4 + "px", width: r.w + 8 + "px", height: r.h + 8 + "px" });
  ring.classList.toggle("editing", !!pad.edit);
  ring.dataset.name = pad.map ? (zoom ? states[pad.map.i].cs[pad.map.j]?.name : states[pad.map.i].name) || "" : "";
  const list = pad.edit?.el.options;
  if (!list) return padHide("padList");
  const box = padLayer("padList"),
    at = pad.edit.el.selectedIndex,
    from = Math.max(0, Math.min(at - 4, list.length - 9));
  box.replaceChildren(
    ...[...list].slice(from, from + 9).map((o, k) => {
      const row = document.createElement("div");
      row.textContent = o.textContent;
      row.className = from + k === at ? "on" : "";
      return row;
    }),
  );
  if (!box.matches(":popover-open")) box.showPopover?.();
  const tall = box.offsetHeight,
    under = r.y + r.h + 8;
  Object.assign(box.style, { left: Math.min(r.x, innerWidth - box.offsetWidth - 12) + "px", minWidth: r.w + "px", top: (under + tall < innerHeight - 60 ? under : Math.max(8, r.y - tall - 8)) + "px" });
}

function padOn() {
  pad.on = true;
  if (typeof musicStart !== "undefined") musicStart();
  pad.scene = "";
  document.documentElement.classList.add("usePad");
  layoutDesk();
  padKeep();
}
// The mouse or keyboard takes over as soon as it's used.
function padOff(e) {
  if (!pad.on || (e.type === "mousemove" && Math.abs(e.movementX) + Math.abs(e.movementY) < 3) || !e.isTrusted) return;
  if (pad.edit) padEditEnd(false);
  pad.on = false;
  document.documentElement.classList.remove("usePad");
  layoutDesk();
  for (const id of ["padRing", "padBar", "padList"]) padHide(id);
}
const padFind = () => [...(navigator.getGamepads?.() || [])].filter((x) => x?.connected && x.mapping === "standard");
function padRead(now) {
  const pads = padFind();
  if (!pads.length || !document.hasFocus()) return void (pad.held = {});
  const down = {};
  let scroll = 0;
  for (const p of pads) {
    p.buttons.forEach((b, i) => {
      if (b.pressed || b.value > 0.5) (down[{ 12: "up", 13: "down", 14: "left", 15: "right" }[i] || i] = true), (pad.id = p.id);
    });
    const [x = 0, y = 0, , ry = 0] = p.axes;
    if (Math.max(Math.abs(x), Math.abs(y)) > 0.5) (down[Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : y > 0 ? "down" : "up"] = true), (pad.id = p.id);
    if (Math.abs(ry) > 0.2) scroll = ry;
  }
  const fresh = Object.keys(down).filter((k) => !pad.held[k]);
  const since = Math.min(50, now - pad.time);
  pad.time = now;
  if (!pad.on) {
    pad.held = down;
    // The first press only wakes the highlight, so nothing is chosen by surprise.
    if (fresh.length) padOn();
    return;
  }
  padKeep();
  for (const k of Object.keys(down)) {
    const first = !pad.held[k];
    if (first) pad.next[k] = now + 380;
    else if (!padDirs[k] || now < pad.next[k]) continue;
    else pad.next[k] = now + 110;
    padDirs[k] ? padMove(k) : padButtons[k]?.();
    padKeep();
  }
  pad.held = down;
  if (scroll) padScroll(scroll * since * 1.1);
  if (fresh.length) padBar();
  padDraw();
}
function padLoop(now) {
  try {
    padRead(now);
  } catch (e) {
    console.error(e);
  }
  pad.frame = padFind().length ? requestAnimationFrame(padLoop) : 0;
}
addEventListener("gamepadconnected", (e) => {
  if (e.gamepad.mapping !== "standard") return showToast("This controller isn’t supported yet.");
  pad.id = e.gamepad.id;
  if (!pad.frame) pad.frame = requestAnimationFrame(padLoop);
});
addEventListener("gamepaddisconnected", () => {
  if (padFind().length) return;
  padOff({ isTrusted: true });
  if (g.people || dialog.open) showToast("Controller disconnected.");
});
for (const x of ["mousemove", "mousedown", "keydown", "wheel"]) addEventListener(x, padOff, { capture: true, passive: true });
