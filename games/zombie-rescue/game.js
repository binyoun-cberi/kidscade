"use strict";

const E = ZombieRescue;
const audio = window.KidscadeAudio;
const $ = id => document.getElementById(id);
const canvas = $("map");
const ctx = canvas.getContext("2d");
const background = document.createElement("canvas");
background.width = background.height = 1400;
const bg = background.getContext("2d");
const tools = [...document.querySelectorAll("[data-tool]")];
const number = n => n.toLocaleString("ko-KR");

const prompts = {
  shelter: "도로를 눌러 대피소를 놓으세요. 최대 85명을 수용합니다.",
  zone: "도로를 포함하도록 지도를 둘러 그리세요. 구역 안으로 들어온 시민이 대피합니다.",
  wall: "준비 중 도로를 가로질러 선을 그리세요. 시민과 감염자 모두 해당 구간을 돌아갑니다.",
  guard: "교차로나 방어벽 가까이에 방어대를 배치하세요. 주변 감염자를 치료합니다.",
  checkpoint: "대피 구역 입구에 설치하세요. 주변의 시민을 보호하고 감염자를 검사·치료합니다.",
  beacon: "도로를 눌러 주변 감염을 차단하는 보호 장치를 설치하세요.",
  truck: "작전 중 구조 지점을 누르세요. 차량이 빈 대피소에서 출발해 도로를 따라 왕복합니다.",
  helicopter: "작전 중 구조 지점을 누르세요. 헬기가 방어벽과 하천을 가로질러 시민을 이송합니다.",
  pulse: "작전 중 도로를 눌러 가까운 감염자 최대 7명을 치료합니다.",
  remove: "준비 중에 시설이나 그린 구역을 누르면 예산을 돌려받습니다.",
  pan: "지도를 끌어 이동하세요. +, −, 중앙으로 시야를 조절할 수 있습니다."
};
const colors = {
  water: "#205c76", river: "#2f7790", stream: "#2a6378", green: "#2b5142", rail: "#8b7b81"
};
const colorsByTool = {
  shelter: "#91f5d8", zone: "#78edb1", wall: "#e8b278", guard: "#6bb9ef",
  checkpoint: "#c8b6f6", beacon: "#ebd388", truck: "#f8d691", helicopter: "#b7e9fb"
};
const unitIcons = Object.fromEntries(Object.keys(colorsByTool).map(kind => [
  kind, new Path2D(document.querySelector("#icon-" + kind + " path").getAttribute("d"))
]));
const drawTools = new Set(["zone", "wall"]);
const runTools = new Set(["truck", "helicopter", "pulse"]);
const preset = new Map([...$("city").options].map(option => [option.value, option.textContent]));
const localAliases = new Map([
  ["증평","jeungpyeong"], ["증평읍","jeungpyeong"], ["증평읍내","jeungpyeong"],
  ["증평읍읍내","jeungpyeong"], ["보강천","jeungpyeong"], ["증평역","jeungpyeong"],
  ["청주","36.635,127.491"], ["서울","37.5665,126.978"]
]);

function practiceMap() {
  const next = E.practice();
  next.scenario = {
    title: "연습 구조 작전",
    population: [80, 480, 900],
    infected: [16, 28, 65],
    target: [0, 0, 0],
    budget: 800,
    duration: 100
  };
  return next;
}

let map = practiceMap();
let state;
let title = "연습 맵";
let selected = "shelter";
let paused = false;
let loading = null;
let builtIn = null;
let places = null;
let zoom = 1, panX = 0, panY = 0;
let drag = null;
let statusTimer;

function notify(message, persistent = false) {
  clearTimeout(statusTimer);
  $("status").textContent = message;
  if (!persistent) statusTimer = setTimeout(() => { $("status").textContent = ""; }, 3200);
}

function showSettings(open) {
  $("settings").hidden = !open;
  $("settings-toggle").setAttribute("aria-expanded", String(open));
  if (open) $("settings-close").focus();
  else if ($("settings").contains(document.activeElement)) $("settings-toggle").focus();
}

function scenarioFor(cityMap, name, local) {
  const density = Math.max(600, Math.min(2200, Math.round((cityMap.usable.length * .72 + cityMap.buildings.length * .5) / 100) * 100));
  const population = local ? [900, 1500, 2400] : [Math.round(density * .65), density, Math.min(3000, Math.round(density * 1.45))];
  return {
    title: local ? "보강천 양안 대피 작전" : name + " 도심 대피 작전",
    hint: local ? "교량 주변을 지키고 양쪽 도로에 대피 거점을 마련하세요." : "도로 연결망과 주요 교차로를 활용해 대피 거점을 확보하세요.",
    population,
    infected: population.map((n, i) => Math.round(n * [.035, .05, .065][i])),
    target: population.map((n, i) => Math.round(n * [.13, .16, .19][i] / 10) * 10),
    budget: local ? 1650 : density > 1400 ? 1500 : 1300,
    duration: local ? 150 : 125
  };
}

const sounds = {
  place: ["ui.click", .26, 100],
  start: ["ui.confirm", .38, 0],
  dispatch: ["ui.open", .38, 160],
  rescue: ["ui.tick", .23, 1300],
  blocked: ["ui.error", .21, 480],
  success: ["success.victory_fanfare", .38, 0],
  failure: ["failure.fail_sting", .28, 0]
};

function playSound(event) {
  const [key, volume, cooldownMs] = sounds[event];
  audio?.play(key, {volume, cooldownMs}).catch(() => {});
}

function syncSound() {
  const button = $("sound");
  const muted = audio?.getSettings().muted ?? true;
  button.disabled = !audio;
  button.setAttribute("aria-pressed", String(!muted));
  button.title = muted ? "효과음 켜기" : "효과음 끄기";
  button.querySelector("use").setAttribute("href", muted ? "#icon-muted" : "#icon-sound");
}

function startMission() {
  if (loading || state.phase !== "plan") return;
  state.phase = "run";
  paused = false;
  playSound("start");
  update();
}

function reset() {
  state = E.make(map, Number($("difficulty").value));
  paused = false;
  drag = null;
  $("result").hidden = true;
  update();
}

function update() {
  const count = E.count(state);
  for (const key of ["c", "z", "safe"]) $(key).textContent = number(count[key]);
  $("budget").textContent = number(state.budget);
  $("time").textContent = Math.max(0, Math.ceil(state.duration - state.time)) + "초";
  $("phase").textContent = loading ? "지도 불러오는 중" : state.phase === "plan" ? "준비 단계" : state.phase === "end" ? "작전 종료" : paused ? "일시 정지" : "구조 작전 중";
  const pauseLabel = paused ? "계속하기" : "일시 정지";
  $("pause").setAttribute("aria-label", pauseLabel);
  $("pause").title = pauseLabel;
  $("pause").querySelector("use").setAttribute("href", paused ? "#icon-start" : "#icon-pause");
  $("start").hidden = state.phase !== "plan";
  $("pause").hidden = state.phase !== "run";
  $("replay").hidden = state.phase !== "end";
  $("pause").disabled = Boolean(loading) || state.phase !== "run";
  $("start").disabled = Boolean(loading) || state.phase !== "plan";
  $("load").disabled = $("load-coordinates").disabled = Boolean(loading);
  $("difficulty").disabled = Boolean(loading) || state.phase === "run";
  $("charges").textContent = state.charges + "회";
  $("target").textContent = state.target ? "대피 / " + number(state.target) : "대피";
  $("mission-title").textContent = map.scenario?.title || "연습 구조 작전";
  $("mission-detail").textContent = state.target
    ? "대피 목표 " + number(state.target) + "명 · 인구 " + number(state.total) + "명. " + map.scenario.hint
    : "인구 " + number(state.total) + "명. 대피 시설을 놓고 최초 감염 위치 주변을 보호하세요.";
  for (const button of tools) {
    const tool = button.dataset.tool;
    button.disabled = tool !== "pan" && (state.phase === "end" || Boolean(loading)
      || (runTools.has(tool) && state.phase !== "run") || (["remove", "wall"].includes(tool) && state.phase !== "plan"));
  }
  if (tools.find(button => button.dataset.tool === selected)?.disabled && !loading) {
    setTool(state.phase === "end" ? "pan" : "shelter");
  }
  if (state.phase === "end") {
    $("result").hidden = false;
    const result = state.target ? (count.safe >= state.target ? "대피 목표 달성" : "대피 목표 미달") : count.z === 0 ? "감염 진압 성공" : "작전 종료";
    $("result").textContent = result + " · 대피 " + number(count.safe) + "명 / 생존 " + number(count.c + count.safe) + "명 / 감염 " + number(count.z) + "명";
  }
}

function trace(context, points, close = false, x = 0, y = 0) {
  if (!points.length) return;
  context.beginPath();
  context.moveTo(points[0].x + x, points[0].y + y);
  for (let i = 1; i < points.length; i++) context.lineTo(points[i].x + x, points[i].y + y);
  if (close) context.closePath();
}

function backdrop() {
  bg.setTransform(1.4, 0, 0, 1.4, 0, 0);
  bg.fillStyle = "#243c3a";
  bg.fillRect(0, 0, 1000, 1000);
  bg.lineCap = bg.lineJoin = "round";
  for (const kind of ["green", "water", "river", "stream", "rail"]) {
    for (const feature of map.terrain.filter(item => item.kind === kind)) {
      trace(bg, feature.path, feature.closed);
      if (feature.closed) {
        bg.fillStyle = colors[kind];
        bg.fill();
      } else {
        bg.lineWidth = kind === "river" ? 14 : kind === "stream" ? 4 : 2;
        bg.strokeStyle = colors[kind];
        bg.stroke();
      }
    }
  }

  bg.beginPath();
  for (const [a, b] of map.edges) {
    const p = map.nodes[a], q = map.nodes[b];
    bg.moveTo(p.x, p.y);
    bg.lineTo(q.x, q.y);
  }
  bg.strokeStyle = "#14292d";
  bg.lineWidth = 6;
  bg.stroke();
  bg.strokeStyle = "#647776";
  bg.lineWidth = 2.1;
  bg.stroke();

  for (const bridge of map.bridges) {
    trace(bg, bridge.path);
    bg.strokeStyle = "#112f3c";
    bg.lineWidth = 10;
    bg.stroke();
    bg.strokeStyle = "#e1b87e";
    bg.lineWidth = 4;
    bg.stroke();
  }

  for (let i = 0; i < map.buildings.length; i++) {
    const polygon = map.buildings[i], h = map.heights[i] || 5;
    trace(bg, polygon, true, h * .9, h * .65);
    bg.fillStyle = "#102126a0";
    bg.fill();
  }
  for (let i = 0; i < map.buildings.length; i++) {
    const polygon = map.buildings[i], h = map.heights[i] || 5;
    const dx = -h * .48, dy = -h * .7;
    for (let j = 0; j < polygon.length; j++) {
      const a = polygon[j], b = polygon[(j + 1) % polygon.length];
      trace(bg, [a, b, {x:b.x + dx,y:b.y + dy}, {x:a.x + dx,y:a.y + dy}], true);
      bg.fillStyle = j % 2 ? "#465e60" : "#566c70";
      bg.fill();
    }
    trace(bg, polygon, true, dx, dy);
    bg.fillStyle = i % 7 === 0 ? "#aeab93" : "#899b95";
    bg.fill();
    bg.strokeStyle = "#bad0bb55";
    bg.lineWidth = .7;
    bg.stroke();
  }

  const named = new Set();
  const labels = [...(map.labels || [])];
  for (const item of [...map.bridges, ...map.terrain]) {
    const p = item.path[Math.floor(item.path.length / 2)];
    if (item.name && p) labels.push({...p, name:item.name});
  }
  bg.font = "bold 15px system-ui";
  bg.textAlign = "center";
  bg.textBaseline = "bottom";
  const labelBoxes = [];
  for (const label of labels) {
    if (label.x < 65 || label.x > 935 || label.y < 45 || label.y > 950 || named.has(label.name)) continue;
    const half = bg.measureText(label.name).width / 2 + 5;
    const box = {left:label.x - half,right:label.x + half,top:label.y - 17,bottom:label.y + 3};
    if (labelBoxes.some(other => box.left < other.right && box.right > other.left
      && box.top < other.bottom && box.bottom > other.top)) continue;
    labelBoxes.push(box);
    named.add(label.name);
    bg.lineWidth = 3;
    bg.strokeStyle = "#132d35";
    bg.strokeText(label.name, label.x, label.y);
    bg.fillStyle = "#ecf0df";
    bg.fillText(label.name, label.x, label.y);
  }
}

function setMap(next, name) {
  map = next;
  title = name;
  $("map-title").textContent = title;
  zoom = 1;
  panX = panY = 0;
  backdrop();
  reset();
  showSettings(false);
}

function view() {
  const k = Math.max(canvas.width, canvas.height) / 1000 * zoom;
  return {k, x: canvas.width / 2 - 500 * k + panX, y: canvas.height / 2 - 500 * k + panY};
}

function clampCamera() {
  const extent = view().k * 1000;
  const x = Math.max(0, (extent - canvas.width) / 2);
  const y = Math.max(0, (extent - canvas.height) / 2);
  panX = Math.max(-x, Math.min(x, panX));
  panY = Math.max(-y, Math.min(y, panY));
}

function circle(context, p, radius) {
  context.arc(p.x, p.y, radius, 0, Math.PI * 2);
}

function unitMarker(kind, p, text = "") {
  ctx.beginPath();
  circle(ctx, p, 10);
  ctx.fillStyle = "#12272d";
  ctx.fill();
  ctx.save();
  ctx.translate(p.x - 7, p.y - 7);
  ctx.scale(7 / 12, 7 / 12);
  ctx.strokeStyle = colorsByTool[kind];
  ctx.lineWidth = 2.3;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.stroke(unitIcons[kind]);
  ctx.restore();
  ctx.textAlign = "center";
  ctx.fillStyle = "#e9fbf8";
  if (text) {
    ctx.font = "11px system-ui";
    ctx.fillText(text, p.x, p.y - 13);
  }
}

function draw() {
  const v = view();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#0e1d22";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(v.k, 0, 0, v.k, v.x, v.y);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 1000, 1000);
  ctx.clip();
  ctx.drawImage(background, 0, 0, 1000, 1000);
  const origin = map.nodes[state.origin];
  if (state.phase === "plan") {
    ctx.beginPath();
    circle(ctx, origin, 28);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffa5b5";
    ctx.stroke();
  }
  for (const unit of state.units) {
    const p = map.nodes[unit.n];
    const color = colorsByTool[unit.type];
    if (unit.path) {
      trace(ctx, unit.path, unit.type === "zone");
      ctx.strokeStyle = color;
      ctx.lineWidth = unit.type === "wall" ? 6 : 2;
      if (unit.type === "zone") {
        ctx.fillStyle = color + "34";
        ctx.fill();
      }
      ctx.stroke();
      if (unit.type === "wall") continue;
    } else {
      const radius = {shelter:18,guard:65,checkpoint:42,beacon:90}[unit.type];
      ctx.beginPath();
      circle(ctx, p, radius);
      ctx.fillStyle = color + "29";
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    unitMarker(unit.type, p, unit.capacity ? unit.used + "/" + unit.capacity : "");
  }
  if (drag?.path?.length > 1) {
    trace(ctx, drag.path, selected === "zone" && drag.path.length > 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = colorsByTool[selected];
    ctx.stroke();
  }

  for (const [kind, color] of [["c", "#f8efd0"], ["z", "#fb8f9f"]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const agent of state.agents) {
      if (agent.kind !== kind) continue;
      const p = E.pos(state, agent), r = kind === "z" ? 2.3 : 1.65;
      const x = p.x + agent.offset, y = p.y - agent.offset;
      ctx.moveTo(x + r, y);
      circle(ctx, {x,y}, r);
    }
    ctx.fill();
  }
  for (const vehicle of state.vehicles) {
    unitMarker(vehicle.type, E.vehiclePosition(state, vehicle), vehicle.cargo.length ? String(vehicle.cargo.length) : "");
  }
  ctx.restore();
}

function mapStatus(next) {
  return "도로 " + number(next.edges.length) + "구간 · 건물 " + number(next.buildings.length) + "개 · 교량 " + number(next.bridges.length) + "구간";
}

async function switchMap(load, name) {
  loading?.abort();
  const controller = new AbortController();
  loading = controller;
  update();
  notify(name + " 지도를 불러오는 중입니다.", true);
  const timer = setTimeout(() => controller.abort(), 36000);
  try {
    const next = await load(controller.signal);
    if (loading !== controller) return;
    setMap(next, name);
    notify(mapStatus(next));
  } catch {
    if (loading !== controller) return;
    notify(name + " 지도를 불러오지 못했습니다.", true);
  } finally {
    clearTimeout(timer);
    if (loading === controller) {
      loading = null;
      update();
    }
  }
}

async function localMap(signal) {
  if (!builtIn) {
    const response = await fetch("maps/jeungpyeong.json", {signal});
    if (!response.ok) throw Error("증평 지도");
    builtIn = await response.json();
  }
  const next = E.graph(builtIn.elements, ...builtIn.center, builtIn.span);
  next.labels = builtIn.landmarks.map(point => ({...next.project(point), name:point.name}));
  next.scenario = scenarioFor(next, "증평읍 읍내", true);
  const north = next.usable.filter(n => next.nodes[n].y < 520 && next.nodes[n].x > 330 && next.nodes[n].x < 730);
  next.spawnNodes = north;
  return next;
}

async function liveMap(lat, lon, name, signal) {
  const d = .006, dl = d / Math.cos(lat * Math.PI / 180);
  const box = [lat-d, lon-dl, lat+d, lon+dl].join(",");
  const filters = [
    '["highway"]["highway"!~"^(construction|proposed|motorway|motorway_link|steps)$"]',
    '["building"]','["natural"="water"]','["waterway"~"^(river|stream|riverbank)$"]',
    '["leisure"="park"]','["landuse"~"^(grass|forest|recreation_ground)$"]','["railway"="rail"]'
  ];
  const query = "[out:json][timeout:20];(" + filters.map(filter => "way" + filter + "(" + box + ");").join("") + ");out geom;";
  const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter"
  ];
  for (const endpoint of endpoints) {
    try {
      const request = AbortSignal.any([signal, AbortSignal.timeout(16000)]);
      const response = await fetch(endpoint + "?data=" + encodeURIComponent(query), {signal:request});
      if (!response.ok) throw Error("지도 서버 " + response.status);
      const data = await response.json();
      const next = E.graph(data.elements, lat, lon);
      next.scenario = scenarioFor(next, name, false);
      return next;
    } catch (error) {
      if (signal.aborted || endpoint === endpoints.at(-1)) throw error;
    }
  }
}

function loadPoint(lat, lon, name) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 70 || Math.abs(lon) > 179.9) {
    notify("위도 −70~70, 경도 −179.9~179.9 범위를 입력하세요.", true);
    return;
  }
  if (builtIn) {
    const [south,west,north,east] = builtIn.bounds;
    if (lat >= south && lat <= north && lon >= west && lon <= east) {
      $("city").value = "jeungpyeong";
      return loadPreset("jeungpyeong");
    }
  }
  $("lat").value = lat;
  $("lon").value = lon;
  switchMap(signal => liveMap(lat, lon, name, signal), name);
}

function loadPreset(key) {
  if (key === "jeungpyeong") {
    $("lat").value = 36.7855;
    $("lon").value = 127.582;
    return switchMap(localMap, "증평읍 읍내");
  }
  if (key === "custom") {
    const lat = $("lat").value, lon = $("lon").value;
    loadPoint(lat === "" ? NaN : Number(lat), lon === "" ? NaN : Number(lon), "직접 지정한 지역");
    return;
  }
  return loadPoint(...key.split(",").map(Number), preset.get(key));
}

function normalize(text) {
  return text.toLocaleLowerCase("ko-KR").replace(/[\s,·-]+/g, "");
}

async function searchPlaces(event) {
  event.preventDefault();
  const query = normalize($("query").value);
  if (query.length < 2) return;
  const results = $("search-results");
  results.replaceChildren();
  const found = [];
  for (const [key, label] of preset) {
    if (key !== "custom" && normalize(label).includes(query)) found.push({label,key});
  }
  const alias = localAliases.get(query);
  if (alias && !found.some(result => result.key === alias)) found.unshift({label:preset.get(alias),key:alias});
  $("search-button").disabled = true;
  try {
    if (!places) {
      const response = await fetch("maps/places-ko.json");
      if (!response.ok) throw Error("동네 목록");
      places = await response.json();
    }
    const candidates = places.filter(([name, , , , alternate]) => normalize(name).includes(query) || alternate?.some(n => normalize(n).includes(query)));
    candidates.sort((a,b) => Number(normalize(b[0]) === query) - Number(normalize(a[0]) === query));
    for (const [name, lat, lon, region] of candidates.slice(0, 8)) {
      if (found.some(result => result.label === name)) continue;
      const place = region || (candidates.filter(candidate => candidate[0] === name).length > 1 ? lat.toFixed(3) + ", " + lon.toFixed(3) : "");
      found.push({label:place ? name + " · " + place : name, name, lat, lon});
    }
  } catch {
    notify("동네 목록을 불러오지 못했습니다.");
  } finally {
    $("search-button").disabled = false;
  }
  for (const item of found.slice(0, 8)) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.label;
    button.onclick = () => {
      $("city").value = item.key || "custom";
      if (item.key) loadPreset(item.key);
      else loadPoint(item.lat, item.lon, item.name);
    };
    results.append(button);
  }
  if (!found.length) results.textContent = "일치하는 동네가 없습니다. 읍·면·동 이름의 일부 또는 좌표로 찾아보세요.";
}

function screenPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {x:(event.clientX - rect.left) * canvas.width / rect.width, y:(event.clientY - rect.top) * canvas.height / rect.height};
}

function mapPoint(p) {
  const v = view();
  return {x:(p.x - v.x) / v.k, y:(p.y - v.y) / v.k};
}

function setTool(next) {
  selected = next;
  const button = tools.find(item => item.dataset.tool === selected);
  $("tool-name").textContent = button.getAttribute("aria-label");
  $("tool-cost").textContent = E.costs[selected] ? "예산 " + E.costs[selected] : "";
  $("tool-help").textContent = prompts[selected];
  canvas.setAttribute("aria-describedby", "tool-help");
  for (const button of tools) button.setAttribute("aria-pressed", String(button.dataset.tool === selected));
}

function pointAction(point) {
  if (point.x < 0 || point.x > 1000 || point.y < 0 || point.y > 1000) return false;
  if (selected === "remove" && E.removeArea(state, point)) return true;
  const n = E.near(map, point.x, point.y);
  if (n < 0) return false;
  if (selected === "remove") return E.remove(state, n);
  if (selected === "pulse") return E.pulse(state, n);
  if (selected === "truck" || selected === "helicopter") return E.dispatch(state, selected, n);
  return E.place(state, selected, n);
}

canvas.addEventListener("pointerdown", event => {
  if (drag || event.button !== 0 || (selected !== "pan" && (loading || state.phase === "end"))) return;
  const point = screenPoint(event);
  drag = {id:event.pointerId, start:point, last:point, moved:false, path:drawTools.has(selected) ? [mapPoint(point)] : null};
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", event => {
  if (drag?.id !== event.pointerId) return;
  const p = screenPoint(event);
  if (Math.hypot(p.x - drag.start.x, p.y - drag.start.y) > 8) drag.moved = true;
  if (selected === "pan" || (!drag.path && drag.moved)) {
    panX += p.x - drag.last.x;
    panY += p.y - drag.last.y;
    clampCamera();
    drag.last = p;
  } else if (drag.path && drag.path.length < 120) {
    const point = mapPoint(p), last = drag.path.at(-1);
    if (Math.hypot(point.x - last.x, point.y - last.y) >= 5) drag.path.push(point);
  }
});
function clearDrag(event) {
  if (drag?.id === event.pointerId) drag = null;
}
canvas.addEventListener("pointercancel", clearDrag);
canvas.addEventListener("lostpointercapture", clearDrag);
canvas.addEventListener("pointerup", event => {
  if (drag?.id !== event.pointerId) return;
  const prev = drag;
  drag = null;
  if (selected === "pan") return;
  const point = mapPoint(screenPoint(event));
  if (!prev.path && prev.moved) return;
  const ok = prev.path ? E.placeArea(state, selected, [...prev.path, point]) : pointAction(point);
  if (ok) playSound(runTools.has(selected) ? "dispatch" : "place");
  else playSound("blocked");
  notify(ok ? "" : prompts[selected]);
  update();
});

$("settings-toggle").onclick = () => showSettings($("settings").hidden);
$("settings-close").onclick = () => showSettings(false);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !$("settings").hidden) showSettings(false);
});
for (const button of tools) button.onclick = () => setTool(button.dataset.tool);
$("load").onclick = () => loadPreset($("city").value);
$("load-coordinates").onclick = () => { $("city").value = "custom"; loadPreset("custom"); };
$("city").onchange = () => {
  if ($("city").value === "custom") $("search").open = true;
  else if ($("city").value !== "jeungpyeong") [$("lat").value,$("lon").value] = $("city").value.split(",");
};
$("place-search").onsubmit = searchPlaces;
$("practice").onclick = () => {
  loading?.abort();
  loading = null;
  setMap(practiceMap(), "연습 맵");
  notify("가상 연습 지도입니다.");
};
$("difficulty").onchange = () => { if (!loading && state.phase !== "run") reset(); };
$("reset").onclick = () => { if (!loading) { reset(); showSettings(false); } };
$("replay").onclick = () => reset();
$("start").onclick = startMission;
$("sound").onclick = () => {
  if (!audio) return;
  audio.setMuted(!audio.getSettings().muted);
  if (!audio.getSettings().muted) playSound("place");
};
audio?.subscribe(event => { if (event.type === "settings") syncSound(); });
syncSound();
$("pause").onclick = () => { paused = !paused; update(); };
$("plus").onclick = () => { zoom = Math.min(5, zoom * 1.25); clampCamera(); };
$("minus").onclick = () => {
  const fit = Math.min(canvas.width, canvas.height) / Math.max(canvas.width, canvas.height);
  zoom = Math.max(fit, zoom / 1.25);
  clampCamera();
};
$("center").onclick = () => { zoom = 1; panX = panY = 0; };

let last = performance.now(), accumulator = 0, lastStatus = 0;
function frame(now) {
  const dt = Math.min(.15, (now - last) / 1000);
  last = now;
  if (state.phase === "run" && !paused && !loading) {
    const rescuedBefore = state.rescued;
    accumulator += dt * Number($("speed").value);
    while (accumulator >= .1 && state.phase === "run") {
      E.tick(state, .1);
      accumulator -= .1;
    }
    if (state.phase === "end") {
      const success = state.target ? state.rescued >= state.target : E.count(state).z === 0;
      playSound(success ? "success" : "failure");
    } else if (state.rescued > rescuedBefore) playSound("rescue");
    if (state.phase === "end" || now - lastStatus > 180) {
      update();
      lastStatus = now;
    }
  } else accumulator = 0;
  draw();
  requestAnimationFrame(frame);
}

new ResizeObserver(([entry]) => {
  const {width,height} = entry.contentRect;
  if (!width || !height) return;
    const density = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    clampCamera();
}).observe(canvas);
backdrop();
reset();
setTool(selected);
requestAnimationFrame(frame);
loadPreset("jeungpyeong");
