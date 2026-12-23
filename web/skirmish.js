"use strict";
const $ = selector => document.querySelector(selector);
const plot = $("canvas");
const ctx = plot.getContext("2d");
let destination;
let frame;
let camera;
let focus = { x: 512, z: 512 };

function dot(x, z, radius, color, ring = false) {
  ctx.beginPath();
  ctx.arc((x - camera.x) * camera.zoom, (z - camera.z) * camera.zoom, radius, 0, 2 * Math.PI);
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  if (ring) ctx.stroke();
  else ctx.fill();
}

function paint({ commander, contacts }) {
  if (commander) focus = commander;
  const zoom = Number($("#zoom").value);
  const span = 1024 / zoom;
  const origin = value => Math.min(1024 - span, Math.max(0, value - span / 2));
  camera = { zoom, x: origin(focus.x), z: origin(focus.z) };
  ctx.clearRect(0, 0, 1024, 1024);
  ctx.font = "18px monospace";
  ctx.fillStyle = "#7b929e";
  ctx.strokeStyle = "#27404d";
  ctx.lineWidth = 1;
  const gap = zoom === 1 ? 128 : zoom === 4 ? 32 : 8;
  for (let i = gap; i < 1024; i += gap) {
    const x = (i - camera.x) * zoom;
    const y = (i - camera.z) * zoom;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 1024);
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
    if (x > 38 && x < 970) ctx.fillText(i, x + 6, 24);
    if (y > 38 && y < 1024) ctx.fillText(i, 8, y - 7);
  }
  for (const c of contacts) dot(c.x, c.z, 6, c.ally ? "#85bfff" : "#ff917e");
  if (destination) dot(destination.x, destination.z, 20, "#ffda7c", true);
  if (commander) {
    dot(commander.x, commander.z, 10, "#91f8c1");
    dot(commander.x, commander.z, 16, "#91f8c1", true);
  }
}

async function poll() {
  try {
    const response = await fetch("state");
    if (!response.ok) throw new Error();
    const state = await response.json();
    if (!frame) {
      $("#seat").textContent = state.seat ? "East" : "West";
      document.title = $("#seat").textContent + " · Commander skirmish";
      [$("#x").value, $("#z").value] = state.target;
    }
    frame = state;
    const c = state.commander;
    $("#clock").textContent = state.tick === null ? "Loading" : "Tick " + state.tick;
    $("#hp").value = c ? Math.round(c.hp) + " / " + c.maximum : "—";
    $("progress").value = c ? c.hp / c.maximum : 0;
    $("#position").value = c ? "X " + c.x + "   Z " + c.z : "—";
    $("#count").value = state.contacts.length;
    if (c && $("button").disabled) $("#status").textContent = "Ready for orders.";
    if (!c && state.tick !== null) $("#status").textContent = "Commander unavailable.";
    $("button").disabled = !c || state.phase !== "live";
    paint(state);
    if (state.phase === "verifying") $("#status").textContent = "Checking both replays…";
    if (state.phase === "verified") {
      $("#status").textContent = "Verified through beat " + state.last_beat + ".";
      return;
    }
    if (state.phase === "failed") {
      $("#status").textContent = "Verification failed. See the terminal for details.";
      return;
    }
    setTimeout(poll, 200);
  } catch {
    $("button").disabled = true;
    $("#status").textContent = "Link closed. Check the terminal for the result.";
  }
}

$("form").onsubmit = async event => {
  event.preventDefault();
  const point = { x: $("#x").valueAsNumber, z: $("#z").valueAsNumber };
  try {
    const response = await fetch("move", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(point)
    });
    const result = await response.json();
    if (!result.ok) throw new Error(result.error);
    destination = point;
    $("#status").textContent = "Sent move to " + point.x + ", " + point.z;
  } catch (error) {
    $("#status").textContent = error.message;
  }
};

$("#zoom").onchange = () => {
  if (frame) paint(frame);
};

plot.onclick = event => {
  if ($("button").disabled) return;
  const box = plot.getBoundingClientRect();
  function coordinate(start, fraction) {
    const point = start + fraction * 1024 / camera.zoom;
    return Math.max(0.1, Math.min(1023.9, Math.round(point * 10) / 10));
  }
  $("#x").value = coordinate(camera.x, (event.clientX - box.left) / box.width);
  $("#z").value = coordinate(camera.z, (event.clientY - box.top) / box.height);
  $("form").requestSubmit();
};
poll();
