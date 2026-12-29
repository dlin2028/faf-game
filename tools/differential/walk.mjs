import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const rows = readFileSync(new URL('../../spec/v2/attachments/queries.tsv', import.meta.url), 'utf8')
  .trimEnd().split(/\r?\n/).slice(1).map(row => row.split('\t'))

export const walkers = ['ual0301', 'uel0301', 'url0301', 'xsl0301']

export function watches(id) {
  assert(walkers.includes(id), 'unknown walker')
  const hits = rows.filter(([key, kind, , operation]) =>
    key === id && kind === 'name' && operation === 'cfunc_CCollisionManipulatorWatchBone.2')
  assert.equal(hits.length, 2)
  return hits.map(([, , name, , , slot, status]) => {
    assert.equal(status, 'hit')
    assert.match(slot, /^\d+$/)
    return { name, slot: Number(slot) }
  })
}

export function walk({ seed = 0, field = 'flat', ids = walkers, still = false, probe = false } = {}) {
  assert(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff)
  assert(['flat', 'slope'].includes(field))
  assert(ids.length && new Set(ids).size === ids.length)
  assert.equal(typeof still, 'boolean')
  assert.equal(typeof probe, 'boolean')
  let state = seed
  function draw(n) {
    if (seed === 0) return 0
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor(state / 2 ** 32 * n)
  }
  const times = [12 + draw(9), 144 + draw(36), 234 + draw(20)]
  const lanes = walkers.map(id => {
    const slots = watches(id)
    const z = 48 + walkers.indexOf(id) * 20
    const dx = 112 - draw(17), dz = draw(4)
    const orders = still ? [] : [
      [times[0], 'move', dx, z + dz],
      [times[1], 'turn', dx, z + (draw(2) ? -12 : 12)],
      [times[2], 'stop'],
    ]
    return { id, x: 48, z, slots, orders }
  })
  for (const id of ids) assert(walkers.includes(id))
  const actors = ids.map(id => lanes.find(u => u.id === id))
  const plan = { kind: 'walk', field, seed, actors, probe, cap: 300 }
  return { plan, script: script(plan) }
}

const observe = `    local function observe(p,slots)
        local id=p:GetEntityId()
        local x,y,z=p:GetPositionXYZ()
        local q=p:GetOrientation()
        mark('body',id,x,y,z,q[4],q[1],q[2],q[3],p:IsUnitState('Moving'))
        local e=p:GetCollisionExtents()
        if e and e.Min and e.Max then
            mark('bounds',id,e.Min[1],e.Min[2],e.Min[3],e.Max[1],e.Max[2],e.Max[3])
        else
            mark('missing',id,'bounds')
        end
        for _,slot in ipairs(slots) do
            local a,b,c=p:GetPositionXYZ(slot)
            local i,j,k=p:GetBoneDirection(slot)
            mark('watch',id,slot,a,b,c,i,j,k)
        end
    end
`

function script({ actors, cap, probe }) {
  const spawn = [], sample = [], orders = []
  for (const [n, { id, x, z, slots, orders: commands }] of actors.entries()) {
    const p = 'u' + n
    spawn.push(`    local ${p}=CreateUnit('${id}',1,${x},16,${z},0,0,0,1,'Land')
    ${p}:SetFireState('1')
    mark('spawn',${p}:GetEntityId(),'${id}',${x},16,${z})`)
    if (probe) sample.push(`        observe(${p},{${slots.map(s => s.slot)}})`)
    for (const [tick, order, dx, dz] of commands) {
      const issue = order === 'stop'
        ? `mark('stop',${p}:GetEntityId())
            IssueStop({${p}})`
        : `local y=GetTerrainHeight(${dx},${dz})
            mark('${order}',${p}:GetEntityId(),${dx},y,${dz})
            IssueClearCommands({${p}})
            IssueMove({${p}},{${dx},y,${dz}})`
      orders.push(`        if t==${tick} then
            ${issue}
        end`)
    }
  }
  return `local setup=import('/lua/sim/ScenarioUtilities.lua')
function OnPopulate()
    setup.InitializeArmies()
end
local function run()
    WaitTicks(5)
    local function mark(kind,...)
        local s='DIFF|'..GetGameTick()..'|'..kind
        for _,v in ipairs(arg) do
            if type(v)=='number' then v=string.format('%.17g',v) end
            s=s..'|'..tostring(v)
        end
        LOG(s)
    end
${probe ? observe : ''}${spawn.join('\n')}
    while GetGameTick()<${cap-1} do
        local t=GetGameTick()
${[...sample, ...orders].join('\n')}
        WaitTicks(1)
    end
    mark('end')
end
function OnStart()
    for i=1,2 do
        GetArmyBrain(i):GetListOfUnits(categories.COMMAND,false,true)[1]:SetFireState('1')
    end
    ForkThread(run)
end
`
}
