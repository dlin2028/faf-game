import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const base = dirname(fileURLToPath(import.meta.url))

function number(value, lo, hi) {
  assert.match(value, /^(0|[1-9]\d*)$/)
  const n = Number(value)
  assert(n >= lo && n <= hi && Number.isSafeInteger(n))
  return n
}

export function records(text, source = "TSV") {
  const [first, ...lines] = text.replace(/\r?\n$/, "").split(/\r?\n/)
  const keys = first.split("\t")
  assert(keys.length > 1 && keys.every(k => /^[a-zA-Z][a-zA-Z0-9_]*$/.test(k)), source)
  assert.equal(new Set(keys).size, keys.length, source)
  return lines.map((line, i) => {
    const parts = line.split("\t")
    assert.equal(parts.length, keys.length, source + " row " + (i + 2))
    return Object.fromEntries(keys.map((name, j) => [name, parts[j]]))
  })
}

function index(rows, key) {
  const map = new Map()
  for (const row of rows) {
    assert(row[key] && !map.has(row[key]), "Missing or duplicate " + key + " " + row[key])
    map.set(row[key], row)
  }
  return map
}

export function sequence(rows, end, native = true) {
  assert.equal(rows.length, end + 1)
  for (let i = 0; i <= end; ++i) {
    const row = rows[i]
    assert.equal(row.beat, String(i))
    assert.match(row.published_state ?? row.state_digest ?? row.state, /^[0-9a-f]{16}$/)
    if (native) {
      const check = row.engine_checksum ?? row.native
      if (i % 50 === 0) assert.match(check, /^[0-9a-f]{32}$/)
      else assert.equal(check, "-")
    }
  }
}

export function virtual(path) {
  assert.match(path, /^\/[a-z0-9()_ .\/-]+$/)
  for (const part of path.slice(1).split("/")) {
    assert(part.length && part !== "." && part !== ".." && !/[. ]$/.test(part))
    assert(!/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(part))
  }
}

function groups(rows, name) {
  return Object.groupBy(rows, r => r[name])
}

function checkConstruction(sample, names) {
  const scale = index(sample("T05","scale"), "id")
  assert.equal(scale.size, 429)
  for (const [id, row] of scale) {
    assert.equal(names.get(id)?.class,"unit")
    for (const k of ["bound_x","bound_y","bound_z"]) assert(Number.isFinite(Number(row[k])) && Number(row[k]) > 0)
    number(row.motion_index,0,255)
  }
  const candidates = sample("T05","category-candidates")
  const links = new Set(candidates.map(r => r.builder + "/" + r.output))
  assert.equal(candidates.length,2938)
  assert.equal(links.size,candidates.length)
  const trees = groups(candidates,"builder")
  assert.equal(Object.keys(trees).length,152)
  const all = new Set()
  for (const [key,direct,count] of [["uel0001",51,109],["ual0001",51,107],["url0001",52,118],["xsl0001",47,95]]) {
    assert.equal(trees[key].length,direct)
    const reachable = new Set([key])
    for (const id of reachable) {
      all.add(id)
      for (const row of trees[id] ?? []) reachable.add(row.output)
    }
    assert.equal(reachable.size,count)
  }
  assert.deepEqual(all, new Set(scale.keys()))
  const tests = index(sample("T06","runs"),"test")
  assert.equal(tests.size,14)
  const samples = sample("T06","samples")
  assert.equal(samples.length,1284)
  assert.equal(samples.filter(r => r.native !== "-").length,34)
  const byTest = groups(samples,"test")
  for (const [key,r] of tests) {
    sequence(byTest[key],number(r.last_beat,0,10000))
    assert.equal(r.live_checks, String(byTest[key].filter(v => v.native !== "-").length))
    assert.match(r.replay_sha256,/^[0-9a-f]{64}$/)
  }
  const edges = sample("T06","edges")
  const accepted = new Set()
  for (const r of edges) {
    const key = r.builder + "/" + r.output
    assert(links.has(key) && !accepted.has(key) && tests.has(r.test),key)
    accepted.add(key)
    assert.equal(r.tick_9,"1")
    assert(["0","1"].includes(r.tick_5))
  }
  assert.equal(accepted.size,2773)
  assert.equal(edges.filter(r => r.tick_5 === "1").length,2761)
  const creators = groups(edges,"builder")
  const actors = index(sample("T06","actors"),"unit")
  assert.deepEqual(new Set(actors.keys()),all)
  for (const [id,row] of actors) {
    virtual(row.model)
    assert.equal(row.choices_5,String((creators[id] ?? []).filter(r => r.tick_5 === "1").length))
    if (id !== "xrb2308") assert.equal(row.choices_9,String((creators[id] ?? []).length))
    if (row.predecessor !== "-") {
      assert(accepted.has(row.predecessor + "/" + id))
      const previous = actors.get(row.predecessor)
      assert.equal(previous.test,row.test)
      assert(Number(previous.seq) < Number(row.seq))
      assert.equal(Number(previous.depth)+1,Number(row.depth))
    }
  }
  const commanders = sample("T06","commanders")
  assert.equal(commanders.length,8)
  for (const c of commanders) {
    assert.equal(c.count,"9")
    assert.deepEqual(c.outputs.split(",").sort(),creators[c.unit].map(e => e.output).sort())
  }
  for (const [key,n] of [["sites",217],["deposits",50],["flow",3912],["orders",32]]) {
    assert.equal(sample("T06",key).length,n)
  }
  assert.equal(sample("T06","orders").filter(o => o.first_full !== "-").length,16)
  return {candidates:links.size,actors:actors.size,accepted:accepted.size}
}

function checkStreams(load, sample, baseline) {
  const views = sample("T01","view")
  assert.equal(views.length,190)
  for (const [i,r] of views.entries()) {
    assert.equal(r.beat,String(i))
    number(r.tick,0,i)
    assert.match(r.observation_sha256,/^[0-9a-f]{64}$/)
  }
  for (const [key,n] of [["T01",4],["T03",217],["T04",1]]) {
    const stream = JSON.parse(load("fixtures/"+key+"/stream.json"))
    const reports = sample(key,"reports")
    const live = key === "T04" ? baseline : sample(key,"samples")
    assert.equal(stream.opcodes[3],n)
    assert.equal(stream.last,0)
    assert.equal(stream.tail.at(-1)[0]+stream.tail.at(-1)[2],stream.size)
    assert.equal(stream.commands,Object.values(stream.opcodes).reduce((a,b)=>a+b,0))
    assert.equal(reports.length,n)
    let last = stream.header
    for (const [i,r] of reports.entries()) {
      const b = number(r.reported_beat,0,live.length-1)
      assert.equal(b,i*50)
      assert.equal(r.source,"0")
      assert.equal(r.digest,live[b].engine_checksum ?? live[b].native)
      last = number(r.offset,last,stream.size-23)+23
      number(r.prior_advances,b,stream.delta)
    }
  }
}

export function audit(folder = base) {
  const load = file => readFileSync(join(folder, file), "utf8")
  const table = file => records(load(file + ".tsv"), file)
  const sample = (id, name) => table("fixtures/" + id + "/" + name)
  const fields = table("catalog/blueprint-fields")
  assert.equal(fields.length,446)
  assert.equal(table("catalog/blueprint-options").length,71)
  assert.equal(fields.find(f => f.owner === "REntityBlueprint" && f.key === "LifeBarRender").reflected_type,"bool")
  const scenario = JSON.parse(load("scenario-duel.json"))
  const duel = "/maps/" + scenario.id + ".v" + String(scenario.release).padStart(4,"0") + "/" + scenario.id
  assert.equal(scenario.expected.scenarioFile,duel + "_scenario.lua")
  assert.equal(scenario.expected.mapName,duel + ".scmap")
  assert.equal(scenario.mass.length+scenario.hydrocarbon.length+scenario.starts.length,scenario.expected.markerCount)
  const maps = JSON.parse(load("maps.json")).maps
  const ids = index(maps, "id")
  assert.equal(ids.size, 54)
  let slots = 0
  const counts = {Mass: 0, Hydrocarbon: 0}
  for (const m of maps) {
    const s = m.scenario.standard
    const n = s.ffa_slots
    assert.equal(m.id.toUpperCase(), m.id)
    assert.equal(m.scenario_file.toLowerCase(), ("/maps/" + m.id + "/" + m.id + "_scenario.lua").toLowerCase())
    assert.deepEqual(m.header.cells, m.headless_load.cells)
    assert.deepEqual(m.header.cells, m.scenario.size)
    assert.equal(s.ffa_armies.length, n)
    assert.equal(new Set(s.ffa_armies).size, n)
    assert.equal(m.builder.rejected_count, n + 1)
    assert.deepEqual(m.builder.accepted_prefix_counts, Array.from({ length: n }, (_, i) => i + 1))
    assert.equal(m.builder.last_slot_only_army, s.ffa_armies[n - 1])
    assert.equal(m.save_metadata.blank_slot_markers, n)
    for (const r of m.save_metadata.resources) {
      assert(Object.hasOwn(counts, r.type))
      counts[r.type] += r.count
    }
    slots += n
  }
  assert.equal(slots, 277)
  assert.deepEqual(counts, {Mass: 3204, Hydrocarbon: 175})
  const registry = sample("T02", "registry")
  const names = index(registry, "identifier")
  const construction = checkConstruction(sample,names)
  assert.equal(names.size, 5334)
  assert.equal(names.get("/props/defaultwreckage/defaultwreckage_prop.bp").ordinal, "4940")
  for (const [i, r] of registry.entries()) {
    assert.equal(r.ordinal, String(i))
    assert.equal(r.class, i < 3701 ? "mesh" : i < 4376 ? "unit" : i < 4941 ? "prop" : "projectile")
  }
  const starts = sample("T02", "starts")
  const states = groups(sample("T02", "states"), "scenario")
  assert.deepEqual(new Set(index(starts, "scenario").keys()), new Set(ids.keys()))
  assert.equal(Object.keys(states).length, ids.size)
  for (const s of starts) {
    assert.match(s.replay_sha256, /^[0-9a-f]{64}$/)
    assert.match(s.startup, /^[0-9a-f]{32}$/)
    assert.match(s.beat50, /^[0-9a-f]{32}$/)
    assert.equal(s.registry_equal, "true")
    assert.equal(s.all_states_through_75, "true")
    assert.equal(s.game_ended, "false")
    number(s.replay_packets, 79, 92)
    number(s.server_packets, 76, 76)
    sequence(states[s.scenario], 75, false)
  }
  assert.equal(new Set(starts.map(s => s.startup)).size, 5)
  for (const [id, length] of [["T01",190],["T03",10816]]) sequence(sample(id, "samples"), length - 1)
  const access = {}
  const idsByTest = new Set(sample("T04","runs").map(x => x.test))
  const creation = new Set(sample("T06","runs").map(x => x.test))
  for (const [id, n] of Object.entries({T01:3330, T02:3443, T03:3298, T04:3288, T06:4011, actions:3906, D01:4429, D03:1179})) {
    const paths = index(id === "actions" ? sample("T06","actions-access") : sample(id,"access"), "vpath")
    access[id] = paths
    assert.equal(paths.size, n)
    for (const [p, item] of paths) {
      virtual(p)
      assert.match(item.provider, /^(folder|[a-z0-9_]+\.(?:scd|nx2))$/)
      if (Object.hasOwn(item,"seen_on")) {
        const cases = id === "T02" ? ids : id === "T04" ? idsByTest : creation
        const set = k => k === "*" ? new Set(cases.keys()) : new Set(k === "-" ? [] : k.split(","))
        const seen = set(item.seen_on)
        assert(seen.size && [...seen].every(x => cases.has(x)))
        assert([...set(item.data_on)].every(x => seen.has(x)))
      } else {
        assert(["map","read","stat","open"].map(k => number(item[k],0,1000000)).some(Boolean))
      }
    }
  }
  const textures = index(table("texture-dimensions"), "vpath")
  assert.equal(textures.size, 3046)
  let cursors = 0
  for (const [p,r] of textures) {
    virtual(p)
    assert(["stat","load"].includes(r.role))
    assert(["T01","D01","D03"].some(id => access[id].has(p)))
    number(r.width,1,16384)
    number(r.height,1,16384)
    number(r.mip_count,1,16)
    if (p.includes("/cursors/")) {
      ++cursors
      assert.deepEqual([r.width, r.height, r.mip_count, r.format], ["32","32","1","B8G8R8A8"])
    }
  }
  assert.equal(cursors,205)
  const assets = new Map()
  for (const paths of Object.values(access)) {
    for (const [name,r] of paths) {
      if (!r.provider.endsWith(".scd") || !/\.(scm|sca|dds)$/.test(name)) continue
      const data = r.data_on !== undefined ? r.data_on !== "-" : Number(r.read)+Number(r.map)+Number(r.open)>0
      assets.set(name, data || assets.get(name) || false)
    }
  }
  const models = index([...table("model-limits"),...table("model-presence")],"vpath")
  const animations = index([...table("animation-timing"),...table("animation-presence")],"vpath")
  assert.equal(models.size,1422)
  assert.equal(animations.size,253)
  assert.equal(assets.size,models.size+animations.size+textures.size)
  for (const [name,data] of assets) {
    if (name.endsWith(".dds")) {
      assert.equal(textures.get(name)?.role,data ? "load" : "stat",name)
      continue
    }
    const row = models.get(name) ?? animations.get(name)
    assert(row,name)
    assert.equal(Object.hasOwn(row,"read_in"),data,name)
    assert.equal(row.version,"5")
    if (name.endsWith(".scm")) number(row.bone_count,1,65535)
    else {
      number(row.frame_count,1,65535)
      const value = Number(row.duration_seconds)
      assert(Number.isFinite(value) && value > 0 && Math.fround(value) === value)
    }
  }
  const slotsByModel = new Map(), namesByModel = new Map()
  for (const [id,n] of [["T01",129],["T02",905],["T03",709],["T04",286],["T06",3623]]) {
    const rows = sample(id, "model-queries")
    assert.equal(rows.length,n)
    for (const r of rows) {
      const path = access[id].get(r.model) ?? (id === "T06" && access.actions.get(r.model))
      assert(path,r.model)
      if (r.status === "miss" || r.status === "error") assert.equal(r.index, "-")
      if (!path.provider.endsWith(".scd")) continue
      const max = Number(models.get(r.model)?.bone_count)
      assert(max > 0 && assets.get(r.model),r.model)
      if (r.status === "count") assert.equal(Number(r.index),max)
      if (r.status !== "hit") continue
      if (r.index === "same") {
        for (const v of r.selector.split(/,|\.\./)) number(v,0,max-1)
      } else number(r.index,0,max-1)
      if (r.kind === "string") {
        const name = r.model + ":" + r.selector
        const slot = r.model + ":" + r.index
        assert.equal(namesByModel.get(name) ?? slot,slot)
        assert.equal(slotsByModel.get(slot) ?? name,name)
        namesByModel.set(name,slot)
        slotsByModel.set(slot,name)
      }
    }
  }
  const settings = JSON.parse(load("fixtures/T01/settings.json"))
  assert.equal(settings.revision,3840)
  const options = index(settings.options, "key")
  assert.equal(options.size,33)
  const selections = new Map()
  for (const o of options.values()) {
    assert.equal(o.values[o.index-1], o.default)
    assert(o.values.every(v => typeof v === (o.key === "AllowObservers" ? "boolean" : "string")))
    selections.set(o.key, new Set([o.default]))
  }
  const evidence = groups(sample("T04","samples"),"test")
  checkStreams(load,sample,evidence["matrix-base"])
  for (const r of evidence["matrix-base"]) assert.equal(r.state,states.SCMP_012[Number(r.beat)].state_digest)
  const matrix = index(sample("T04","runs"), "test")
  assert.equal(matrix.size,229)
  assert.equal(Object.keys(evidence).length,matrix.size)
  for (const [key, g] of matrix) {
    const beats = number(g.last_beat,52,550)
    sequence(evidence[key], beats)
    assert.equal(g.native_0,evidence[key][0].native)
    assert.equal(g.native_50,evidence[key][50].native)
    assert.equal(g.playback_checks,"true",key)
    assert.equal(g.state_prefix,"true",key)
    assert.equal(g.focused_checks_equal,key.startsWith("matrix-s") ? "-" : "true")
    assert.match(g.replay_sha256,/^[0-9a-f]{64}$/)
    const count = g.slot_factions.split(",").length
    assert.equal(g.teams.split(",").length,count)
    assert.equal(g.opponents.split(",").length,count)
    assert(g.opponents.split(",").every(x => settings.ai.includes(x)))
    assert(count <= ids.get(g.map.toUpperCase()).scenario.standard.ffa_slots)
    if (g.override !== "-") {
      const value = JSON.parse(g.wire_value_json)
      assert(options.get(g.override).values.includes(value))
      selections.get(g.override).add(value)
    }
  }
  for (const [key,set] of selections) assert.deepEqual(set,new Set(options.get(key).values))
  const units = sample("T04","units")
  assert(units.every(r => names.get(r.blueprint)?.class === "unit"))
  const stats = groups(sample("T04","economy"),"personality")
  assert.equal(settings.ai.length,12)
  for (const key of settings.ai) assert.deepEqual(stats[key].map(s => Number(s.beat)),Array.from({length:12},(_,i)=>i*50))
  for (const file of readdirSync(folder).filter(f => f.endsWith(".md"))) {
    const body = load(file)
    for (const m of body.matchAll(/\]\(([^)\s]+)\)/g)) {
      const url = m[1].split("#")[0]
      if (!url || /^https:\/\//.test(url)) continue
      assert(!url.includes(":"),file+" "+url)
      readFileSync(resolve(folder, url))
    }
  }
  return {maps:ids.size, slots, registry:names.size, textures:textures.size, cursors, models:models.size, animations:animations.size, selectors:slotsByModel.size, trials:matrix.size, options:options.size, personalities:settings.ai.length,...construction}
}

if (import.meta.main) console.log(audit())
