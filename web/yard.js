"use strict";

const $ = selector => document.querySelector(selector);
const board = $("#board");
const ctx = board.getContext("2d", { alpha: false });
const buttons = Array.from(document.querySelectorAll(".runners button"));
const stations = Array.from(document.querySelectorAll(".stations button"), (button, i) => ({
  name: button.querySelector("kbd").textContent, z: 32*(i+1), button
}));
const teams = [
  { name: "West", paint: "#33c7ff", light: "#b5f5ff", shade: "#126491", ink: "#063d60" },
  { name: "East", paint: "#ff5539", light: "#ffb481", shade: "#b02d20", ink: "#691f1c" },
];
const YARD = 128;
const SIZE = 1024;
const SCALE = SIZE / YARD;
const RADIUS = 10;
const TAU = Math.PI * 2;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function line(g, path, width, color) {
  g.beginPath();
  for (const [x, y] of path) g.lineTo(x, y);
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
}

function shape(g, path, color) {
  g.beginPath();
  for (const [x, y] of path) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = color;
  g.fill();
}

function disk(g, x, y, radius, color) {
  g.beginPath();
  g.arc(x, y, radius, 0, TAU);
  g.fillStyle = color;
  g.fill();
}

function ring(g, radius, width, color, start = 0, end = TAU) {
  g.beginPath();
  g.arc(0, 0, radius, start, end);
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
}

function polygon(sides, radius) {
  return Array.from({ length: sides }, (_, i) => {
    const angle = (i + .5) * TAU / sides;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
}

// All fixed geometry shares the board's 1024-unit drawing space.
function landscape() {
  const image = document.createElement("canvas");
  image.width = image.height = SIZE * 1.5;
  const g = image.getContext("2d", { alpha: false });
  g.scale(1.5, 1.5);
  let seed = 436;
  const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const between = (low, high) => low + (high - low) * random();

  const sun = g.createRadialGradient(430, 358, 25, 490, 500, 770);
  sun.addColorStop(0, "#e5b77d");
  sun.addColorStop(.6, "#cf965e");
  sun.addColorStop(1, "#a87049");
  g.fillStyle = sun;
  g.fillRect(0, 0, SIZE, SIZE);

  for (let i = 0; i < 1600; i++) {
    const x = random() * SIZE, y = random() * SIZE;
    const w = between(6, 88), h = w * between(.1, .6);
    shape(g, [[x, y], [x+w*.3, y-h*.6], [x+w, y-h], [x+w*.7, y], [x+w*.1, y+h*.25]],
      random() > .5 ? "#ffe1a014" : "#8844280c");
  }

  function track(path, faded = false) {
    g.save();
    g.globalAlpha = faded ? .37 : .67;
    line(g, path, 54, "#7343242e");
    line(g, path, 44, "#764c388a");
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i-1];
      const dx = path[i][0] - x, dy = path[i][1] - y;
      g.save();
      g.translate(x, y);
      g.rotate(Math.atan2(dy, dx));
      for (let j = 3; j < Math.hypot(dx, dy); j += 15) {
        g.fillStyle = "#543a2e";
        g.fillRect(j, -18, 6, 38);
        g.fillStyle = "#976941";
        g.fillRect(j, -18, 5, 35);
        g.fillStyle = "#d2965f";
        g.fillRect(j, -17, 1, 34);
      }
      g.restore();
    }
    for (const offset of [-11, 11]) {
      const rail = path.map(([x, y]) => [x, y+offset]);
      line(g, rail, 6, "#46372f");
      line(g, rail, 2, "#d5b18b");
    }
    g.restore();
  }
  for (const station of stations) {
    const y = station.z * SCALE;
    const direction = y < 512 ? -1 : 1;
    for (let i = 0; i < 500; i++) {
      disk(g, random()*SIZE, y+between(-32, 32), between(1, 4), "#64361e30");
    }
    track([[-10, y + 90*direction], [145, y + 90*direction], [348, y],
      [676, y], [879, y + 90*direction], [1034, y + 90*direction]], true);
    track([[-10, y], [1034, y]]);
  }
  for (const x of [422, 602]) {
    line(g, [[x, -5], [x, SIZE+5]], 11, "#72492f41");
    line(g, [[x, -5], [x, SIZE+5]], 5, "#695142a0");
    line(g, [[x-1, -5], [x-1, SIZE+5]], 2, "#c09064");
    for (let y = 0; y < SIZE; y += 32) {
      g.fillStyle = "#5e4637";
      g.fillRect(x-5, y, 10, 4);
      g.fillStyle = "#e1b886";
      g.fillRect(x-5, y, 10, 1.5);
    }
  }

  for (const station of stations) {
    g.save();
    g.translate(SIZE/2, station.z * SCALE);
    shape(g, polygon(8, 89), "#5b4536");
    shape(g, polygon(8, 85), "#ab9171");
    shape(g, polygon(8, 81), "#92795e");
    for (let i = 0; i < 8; i++) {
      line(g, [[0, 0], [72, 30]], 2, "#755d46");
      line(g, [[58, -13], [58, 13]], 5, "#d0ba91");
      g.rotate(TAU/8);
    }
    g.restore();

    for (const x of [144, 880]) {
      g.save();
      g.translate(x, station.z * SCALE);
      if (x > 512) g.scale(-1, 1);
      shape(g, [[-61,-44], [35,-44], [67,0], [35,44], [-61,44]], "#584b4066");
      for (const y of [-1, 1]) {
        line(g, [[-62, y*22], [-62, y*45], [-31, y*45]], 4, "#ffead391");
        line(g, [[9, y*45], [35, y*45], [46, y*31]], 4, "#ffead391");
      }
      for (const xOffset of [73, 91]) {
        line(g, [[xOffset,-17], [xOffset+11,0], [xOffset,17]], 7, "#ffecd895");
      }
      g.restore();
    }
  }

  function stone(x, y, size) {
    g.save();
    g.translate(x, y);
    g.scale(size, size*between(.63, .94));
    g.rotate(between(-.52, .52));
    const rim = polygon(7, 1).map(([a,b]) => [a * between(.8,1.13), b * between(.8,1.1)]);
    const top = rim.map(([a,b]) => [a*.65-.18, b*.64-.29]);
    shape(g, rim.map(([a,b]) => [a+.3,b+.47]), "#4a281d67");
    shape(g, rim, "#69402d");
    for (let i = 0; i < 7; i++) {
      const n = (i+1)%7;
      shape(g, [rim[i], rim[n], top[n], top[i]], ["#7d432d", "#8e4d30", "#ad5e39",
        "#b66f43", "#ecac6b", "#d1874e", "#914c32"][i]);
    }
    shape(g, top, random() < .5 ? "#c6804b" : "#d89052");
    shape(g, [top[3], top[4], top[5], [0,0]], "#f0ae6d9e");
    g.restore();
  }
  for (let i = 0; i < 390; i++) {
    const x = random()*SIZE, y = random()*SIZE;
    if (Math.abs(x-512) < 96 || Math.abs(y%256-128) > 91) continue;
    stone(x, y, between(1.8, 6.5));
    if (i%4) continue;
    for (let n = 0; n < 10; n++) {
      line(g, [[x+7,y], [x+7+between(-8, 8), y-between(3, 12)]], 2,
        random() < .5 ? "#936637" : "#e6b65d");
    }
  }
  for (const [x, y, r] of [
    [32,31,84], [151,10,52], [271,38,23], [396,-15,52], [717,-5,66], [924,54,46],
    [1004,61,91], [3,387,57], [992,364,29], [1000,661,52], [13,692,39],
    [21,976,85], [112,1020,82], [266,968,22], [612,1033,33], [775,1013,56], [983,994,75],
  ]) {
    for (let i = 0; i < 16; i++) {
      stone(x+between(-r*2,r*2), y+between(-r*1.2,r*1.2), r*between(.06,.52));
    }
    stone(x, y, r);
    stone(x+r*.72, y+r*.51, r*.47);
  }

  for (let i = 0; i < 65000; i++) {
    const size = between(.6, 2.3);
    g.fillStyle = random() < .5 ? "#592d181a" : "#fff0b41f";
    g.fillRect(random()*SIZE, random()*SIZE, size, size*.78);
  }
  for (let x = 64; x < SIZE; x += 128) {
    for (let y = 64; y < SIZE; y += 128) {
      line(g, [[x-5, y], [x+5, y]], 2, "#fff6dc7a");
      line(g, [[x, y-5], [x, y+5]], 2, "#fff6dc7a");
    }
  }
  for (let i = 0; i < 4; i++) {
    g.translate(SIZE, 0);
    g.rotate(TAU/4);
    line(g, [[0,0], [SIZE,0]], 22, "#1b151342");
    for (let x = 32; x < SIZE; x += 32) {
      line(g, [[x, 0], [x, x%128 === 0 ? 12 : 6]], 2, "#fff1cd98");
    }
  }
  return image;
}

function vehicle(g, team) {
  g.fillStyle = "#181d21";
  for (const x of [-29, 10]) {
    for (const y of [-23, 10]) {
      g.fillRect(x, y, 19, 13);
      for (let t = x+2; t < x+18; t += 4) {
        g.fillStyle = "#485054";
        g.fillRect(t, y+2, 2, 9);
      }
      g.fillStyle = "#181d21";
    }
  }
  shape(g, [[-32,-14], [-21,-19], [19,-19], [34,-12], [34,12], [19,19], [-21,19], [-32,14]], "#202226");
  shape(g, [[-27,-14], [-14,-16], [18,-16], [31,-10], [31,10], [18,16], [-14,16], [-27,14]], team.shade);
  shape(g, [[-28,-13], [17,-14], [30,-9], [30,6], [19,12], [-28,12]], team.paint);
  line(g, [[-26,-12], [16,-13], [28,-8]], 3, team.light);
  shape(g, [[-10,-10], [9,-10], [16,-6], [16,6], [9,10], [-10,10], [-15,5], [-15,-5]], team.ink);
  shape(g, [[-7,-9], [6,-9], [11,-5], [11,6], [6,8], [-7,8]], "#141d27");
  shape(g, [[-4,-7], [5,-7], [8,-4], [-4,0]], "#69848f");
  line(g, [[-15,-6], [-15,6]], 3, team.light);
  for (const x of [-26, -22, -18]) line(g, [[x,-6],[x,6]], 2, team.shade);
  line(g, [[18,-7], [23,0], [18,7]], 4, "#fff6de");
  for (const y of [-8, 4]) {
    g.fillStyle = "#fff8cd";
    g.fillRect(29, y, 4, 5);
  }
}

function stationAt(unit) {
  return stations.find(s => Math.hypot(unit.x - 64, unit.z - s.z) <= RADIUS);
}

function updateStation(station, units) {
  const counts = [0, 0];
  for (const unit of units) if (stationAt(unit) === station) counts[unit.side]++;
  station.owner = counts[0] === counts[1] ? null : teams[Number(counts[1] > counts[0])];
  const label = station.button.querySelector("span");
  const status = station.owner?.name || (counts[0] ? "Tied" : "Open");
  if (label.textContent !== status) {
    label.textContent = status;
    station.button.className = status.toLowerCase();
  }
}

function drawStation(station) {
  const owner = station.owner;
  const color = owner ? owner.paint : "#fff2cd";
  const radius = RADIUS*SCALE;
  ctx.save();
  ctx.translate(512, station.z*SCALE);
  disk(ctx, 0, 0, radius, color + (owner ? "65" : "24"));
  ring(ctx, radius, 7, "#3d302299");
  ctx.setLineDash([19, 6]);
  ring(ctx, radius, 4, color);
  ctx.setLineDash([]);
  disk(ctx, 4, 8, 36, "#33271aaa");
  shape(ctx, polygon(8, 40), "#252930");
  shape(ctx, polygon(8, 36), "#666665");
  shape(ctx, polygon(8, 32), "#292e32");
  ring(ctx, 24, 3, color);
  shape(ctx, [[4,-17], [-13,3], [-2,3], [-5,17], [13,-4], [2,-4]], color);
  shape(ctx, [[-21,-100], [21,-100], [21,-73], [15,-67], [-15,-67], [-21,-73]], "#222629");
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  ctx.font = "900 24px Arial";
  ctx.fillText(station.name, 0, -75);
  ctx.restore();
}

const ground = landscape();
const sprites = new Map();
let snapshot;
let phase = "connecting";
let selected = null;
let hovered = null;
let squad = [];
let orderQueue = Promise.resolve();
let redraw = true;

function renderOrder(sprite) {
  const { order } = sprite;
  const color = teams[snapshot.seat].light;
  ctx.save();
  ctx.scale(SCALE, SCALE);
  ctx.setLineDash([1, .65]);
  const path = [[sprite.x, sprite.z], [order.x, order.z]];
  line(ctx, path, .75, "#162025e8");
  line(ctx, path, .35, color);
  ctx.setLineDash([]);
  ctx.translate(order.x, order.z);
  disk(ctx, 0, 0, 2.4, "#101d26a8");
  ring(ctx, 2.3, .35, color);
  disk(ctx, 0, 0, .7, color);
  ctx.restore();
}

function renderUnit(unit, time) {
  const sprite = sprites.get(unit.id);
  const team = teams[unit.side];
  const active = unit.id === selected;
  const x = sprite.x * SCALE, y = sprite.z * SCALE;
  ctx.save();
  ctx.translate(x, y);
  if (active || unit.id === hovered) {
    disk(ctx, 0, 0, 48, team.paint+"60");
    ring(ctx, 46, 8, "#14202a99");
    ring(ctx, 46, 4, active ? "#fff" : team.light);
    if (active) {
      for (let i = 0; i < 4; i++) {
        ctx.rotate(TAU/4);
        shape(ctx, [[-9,61], [9,61], [0,49]], "#fff");
      }
    }
  }
  ctx.save();
  ctx.translate(4, 7);
  ctx.rotate(sprite.heading);
  ctx.fillStyle = "#311b1299";
  ctx.fillRect(-30, -20, 63, 43);
  ctx.restore();
  ctx.save();
  ctx.rotate(sprite.heading);
  if (sprite.moving && !reduced.matches) {
    for (let i = 0; i < 7; i++) {
      const t = (time/440 + i/7)%1;
      ctx.globalAlpha = .65*(1-t);
      disk(ctx, -26-t*44, (i%2 ? 1 : -1)*(14+t*8), 5+t*14, "#ffe2ab");
    }
    ctx.globalAlpha = 1;
  }
  vehicle(ctx, team);
  ctx.restore();
  if (unit.side === snapshot.seat) {
    const yOffset = y < 72 ? 51 : -51;
    const xOffset = Math.max(18-x, Math.min(0, SIZE-18-x));
    ctx.translate(xOffset, yOffset);
    disk(ctx, 0, 0, 17, "#161f26");
    ring(ctx, 16, 2.5, active ? "#fff" : team.paint);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 21px Arial";
    ctx.textAlign = "center";
    ctx.fillText(String(squad.findIndex(u => u.id === unit.id)+1), 0, 7);
  }
  ctx.restore();
}

function draw(time) {
  requestAnimationFrame(draw);
  const units = snapshot?.units || [];
  const dimension = Math.max(1, Math.round(board.clientWidth * Math.min(devicePixelRatio, 2)));
  if (!redraw && dimension === board.width) return;
  redraw = false;
  if (dimension !== board.width) board.width = board.height = dimension;
  ctx.setTransform(dimension/SIZE, 0, 0, dimension/SIZE, 0, 0);
  ctx.drawImage(ground, 0, 0, SIZE, SIZE);
  for (const station of stations) drawStation(station);
  for (const unit of units) {
    const s = sprites.get(unit.id);
    const t = phase === "live" && !reduced.matches ? Math.min(1, Math.max(0, time-s.start)/110) : 1;
    s.x = s.fromX + (unit.x-s.fromX)*t;
    s.z = s.fromZ + (unit.z-s.fromZ)*t;
    if (t < 1) redraw = true;
    if (s.order) renderOrder(s);
  }
  for (const unit of units) if (unit.id !== selected) renderUnit(unit, time);
  const active = units.find(u => u.id === selected);
  if (active) renderUnit(active, time);
}

function hint() {
  redraw = true;
  const n = squad.findIndex(u => u.id === selected);
  board.toggleAttribute("data-target", n >= 0);
  for (const { button, name } of stations) {
    button.disabled = n < 0;
    button.title = n < 0 ? "Select a runner first" : "Move runner " + (n+1) + " to station " + name;
  }
  for (const [i, button] of buttons.entries()) {
    button.setAttribute("aria-pressed", String(i === n));
    button.disabled = phase !== "live" || !squad[i];
  }
  let message = "Select a runner, then click or tap the yard to move.";
  if (n >= 0) message = "Runner " + (n+1) + " selected. Choose a point or station.";
  if (phase === "done") message = $("#banner h2").textContent + " · " + $("#banner p").textContent;
  if (phase === "verifying") message = "Orders closed. Waiting for the verified result.";
  if (phase === "offline") message = "Connection lost. Orders resume when the link returns.";
  if (phase === "error") message = "Orders paused.";
  $("#hint").textContent = message;
}

function setPhase(next, detail = "") {
  if (phase === next && next !== "error") return;
  phase = next;
  const status = {
    live: "Live", offline: "Reconnecting", verifying: "Verifying", error: "Error", done: "Final"
  };
  $("#link").dataset.state = phase;
  $("#connection").textContent = status[phase];
  if (phase !== "live") {
    selected = null;
    hovered = null;
    board.removeAttribute("data-hover");
  }
  $("#banner").hidden = phase === "live" || phase === "offline";
  $("#inspect").hidden = phase !== "done";
  $("#alert").hidden = true;
  if (phase === "done") {
    const winner = snapshot.winner;
    $("#banner h2").textContent = winner === 0 ? "Draw" : teams[winner-1].name + " wins";
    $("#banner p").textContent = "West " + snapshot.score[0] + " · East " + snapshot.score[1] + " · Tick " + snapshot.tick;
    for (const sprite of sprites.values()) {
      sprite.order = null;
      sprite.moving = false;
    }
  } else if (phase === "verifying") {
    $("#banner h2").textContent = "Verifying match";
    $("#banner p").textContent = "Checking both replays before announcing the result.";
  } else if (phase === "error") {
    $("#banner h2").textContent = "Match error";
    $("#banner p").textContent = detail;
  }
  hint();
}

function updateRunners() {
  for (const [i, unit] of squad.entries()) {
    const sprite = sprites.get(unit.id);
    const at = stationAt(unit);
    const status = sprite.moving || sprite.order ? "Moving" : at ? "At " + at.name : "Idle";
    const label = buttons[i].querySelector("span");
    if (label.textContent !== status) label.textContent = status;
  }
}

function applyState(data) {
  const previous = snapshot;
  snapshot = data;
  redraw = true;
  const now = performance.now();
  for (const station of stations) updateStation(station, data.units);
  for (const unit of data.units) {
    if (!sprites.has(unit.id)) {
      sprites.set(unit.id, { x: unit.x, z: unit.z, heading: unit.side ? Math.PI : 0 });
    }
    const sprite = sprites.get(unit.id);
    const last = previous?.units.find(other => other.id === unit.id);
    if (!last || unit.x !== last.x || unit.z !== last.z) {
      sprite.fromX = sprite.x;
      sprite.fromZ = sprite.z;
      sprite.start = now;
      if (last) sprite.heading = Math.atan2(unit.z-last.z, unit.x-last.x);
      sprite.moving = Boolean(last);
    } else if (data.tick !== previous.tick) {
      sprite.moving = false;
    }
    const order = sprite.order;
    if (order && Math.hypot(unit.x-order.x, unit.z-order.z) < 1) sprite.order = null;
  }
  const own = data.units.filter(u => u.side === data.seat).sort((a,b) => a.id-b.id);
  const changed = !previous || squad.length !== own.length || squad.some((u,i) => u.id !== own[i].id);
  squad = own;
  if (changed) {
    if (!own.some(u => u.id === selected)) selected = null;
    $(".squad").className = "squad " + teams[data.seat].name.toLowerCase();
    for (const [i, button] of buttons.entries()) {
      const g = button.querySelector("canvas").getContext("2d");
      g.setTransform(1.35, 0, 0, 1.35, 52, 38);
      g.clearRect(-39, -29, 78, 58);
      if (own[i]) vehicle(g, teams[data.seat]);
      else button.querySelector("span").textContent = "Waiting";
    }
    hint();
  }
  for (const [side, team] of teams.entries()) {
    const row = $("." + team.name.toLowerCase() + ".team");
    row.querySelector("small").hidden = side !== data.seat;
    const score = data.score[side];
    if (!previous || score !== previous.score[side]) {
      row.querySelector("output").textContent = String(score).padStart(2, "0");
      row.querySelector("progress").value = score;
    }
  }
  if (data.tick !== previous?.tick) $("#tick").textContent = data.tick;
  if (data.error) setPhase("error", data.error);
  else if (data.winner !== null) setPhase("done");
  else if (data.verifying) setPhase("verifying");
  else setPhase("live");
  updateRunners();
}

async function request(path, options) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 3500);
  try {
    const response = await fetch(path, { ...options, cache: "no-store", signal: abort.signal });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Request failed.");
    return result;
  } finally {
    clearTimeout(timer);
  }
}

function valid(data) {
  return [0, 1].includes(data.seat) && Number.isInteger(data.tick) &&
    [null, 0, 1, 2].includes(data.winner) &&
    Array.isArray(data.score) && data.score.length === 2 && data.score.every(Number.isFinite) &&
    Array.isArray(data.units) && data.units.every(u => Number.isSafeInteger(u.id) &&
      [0, 1].includes(u.side) && Number.isFinite(u.x) && Number.isFinite(u.z));
}

async function poll() {
  try {
    const data = await request("state");
    if (valid(data)) applyState(data);
    else setPhase("error", data.error || "Invalid match state.");
  } catch {
    setPhase("offline");
  }
  if (phase !== "done") setTimeout(poll, phase === "live" ? 100 : 750);
}

function select(id) {
  if (phase !== "live") return;
  selected = id;
  hint();
}

function move(x, z) {
  if (phase !== "live" || selected === null) return;
  const id = selected;
  const sprite = sprites.get(id);
  const clamp = n => Math.max(1, Math.min(127, Math.round(n*100)/100));
  const order = { id, x: clamp(x), z: clamp(z) };
  sprite.order = order;
  redraw = true;
  $("#alert").hidden = true;
  updateRunners();
  orderQueue = orderQueue.then(async () => {
    if (phase !== "live" || order !== sprite.order) return;
    try {
      await request("move", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(order)
      });
    } catch (error) {
      if (order !== sprite.order || phase !== "live") return;
      sprite.order = null;
      redraw = true;
      $("#alert").textContent = "Order failed. " + error.message;
      $("#alert").hidden = false;
      updateRunners();
    }
  });
}

function pointer(event) {
  const rect = board.getBoundingClientRect();
  const x = (event.clientX-rect.left)*YARD/rect.width;
  const z = (event.clientY-rect.top)*YARD/rect.height;
  let distance = Math.max(5.4, 18*YARD/rect.width);
  let nearest = null;
  for (const unit of squad) {
    const sprite = sprites.get(unit.id);
    const d = Math.hypot(sprite.x-x, sprite.z-z);
    if (d < distance) {
      nearest = unit.id;
      distance = d;
    }
  }
  return { x, z, nearest };
}

board.addEventListener("pointermove", event => {
  const nearest = phase === "live" && event.pointerType !== "touch" ? pointer(event).nearest : null;
  if (hovered === nearest) return;
  hovered = nearest;
  redraw = true;
  board.toggleAttribute("data-hover", hovered !== null);
});
board.addEventListener("pointerleave", () => {
  hovered = null;
  redraw = true;
  board.removeAttribute("data-hover");
});
board.addEventListener("click", event => {
  const {x, z, nearest} = pointer(event);
  if (nearest !== null) select(nearest);
  else move(x, z);
});
board.addEventListener("contextmenu", event => {
  event.preventDefault();
  const {x,z} = pointer(event);
  move(x, z);
});
buttons.forEach((button, i) => button.addEventListener("click", () => select(squad[i].id)));
for (const station of stations) station.button.addEventListener("click", () => move(64, station.z));

const rules = $("#instructions");
$("#help").addEventListener("click", () => rules.showModal());
$("#inspect").addEventListener("click", () => {
  $("#banner").hidden = true;
  $("#result").hidden = false;
});
$("#result").addEventListener("click", () => {
  $("#banner").hidden = false;
  $("#result").hidden = true;
});
document.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || rules.open) return;
  const station = stations.find(s => s.name === event.key.toUpperCase());
  if (event.key === "Escape") select(null);
  if (station) move(64, station.z);
  if (/^[123]$/.test(event.key)) {
    const unit = squad[Number(event.key)-1];
    if (unit) select(unit.id);
  }
});
const fullscreen = $("#fullscreen");
fullscreen.hidden = !document.fullscreenEnabled;
fullscreen.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    fullscreen.hidden = true;
  }
});
document.addEventListener("fullscreenchange", () => {
  fullscreen.title = document.fullscreenElement ? "Exit fullscreen" : "Enter fullscreen";
  fullscreen.setAttribute("aria-label", fullscreen.title);
});

requestAnimationFrame(draw);
poll();
