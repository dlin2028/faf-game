import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { atlas, world } from '../generators/map/atlas.mjs'

const profiles = JSON.parse(readFileSync(new URL('../spec/reference/maps.json',import.meta.url))).maps

test('each stock profile is associated with exactly one new independent scenario', () => {
    assert.equal(atlas.length,54)
    for (const k of ['id','title','source','seed']) {
        assert.equal(new Set(atlas.map(m=>m[k])).size,54,k)
    }
    assert.deepEqual(atlas.map(m=>m.source),profiles.map(p=>p.id))
    for (const [i,m] of atlas.entries()) {
        const {scenario,save_metadata,headless_load} = profiles[i]
        assert.match(m.id,/^[a-z]+(?:_[a-z]+)*$/)
        assert.equal(m.id,m.title.toLowerCase().replaceAll(' ','_'))
        assert.deepEqual([m.side,m.side],scenario.size)
        assert.equal(m.slots,scenario.standard.ffa_slots)
        assert.deepEqual(m.order,scenario.standard.ffa_armies)
        assert.equal(m.rush,scenario.norushradius)
        assert.equal(m.water,headless_load.water_enabled)
        assert.deepEqual(m.waterLevels,headless_load.water_y)
        assert.deepEqual([m.low,m.high],headless_load.terrain_y)
        for (const [col,label] of [['mass','Mass'],['hydro','Hydrocarbon']]) {
            assert.equal(m[col],save_metadata.resources.find(x=>x.type===label)?.count??0)
        }
    }
    assert.deepEqual(['slots','mass','hydro'].map(k=>atlas.reduce((a,b)=>a+b[k],0)),[277,3204,175])
})

function checkField(p, m) {
    const n=p.side
    const at=(x,z)=>m.floor[Math.round(z)*(n+1)+Math.round(x)]*m.heightScale
    assert.equal(m.floor.length,(n+1)**2)
    assert.equal(m.heightScale,1/128)
    assert.equal(m.mass.length,p.mass)
    assert.equal(m.hydrocarbon.length,p.hydro)
    assert.equal(m.sea,p.waterLevels[0])
    assert.deepEqual(m.starts.map(r=>r[0]),p.order)
    assert.equal(m.noRushRadius,p.rush)
    assert.ok(m.floor.includes(p.low*128)&&m.floor.includes(p.high*128))
    assert.ok(m.floor.every(h=>h>=p.low*128&&h<=p.high*128))
    const wet=p.low<m.sea
    assert.equal(wet,m.floor.some(h=>h<m.sea*128))
    if(n<=512&&p.slots<=4) {
        const middle=m.mass.filter(([,x,,z])=>Math.hypot(x-n/2,z-n/2)<=8)
        assert.ok(middle.length>=p.slots,p.id+' lacks a shared expansion')
        assert.equal(at(n/2,n/2),m.starts[0][2])
    }
    const sites=[...m.starts,...m.mass,...m.hydrocarbon]
    const names=new Set()
    const center=m.starts[0][2]
    for(const [i,[name,x,y,z]] of sites.entries()){
        assert.ok(!names.has(name),name)
        names.add(name)
        const home=i<p.slots
        assert.equal(x%1,home?0:.5)
        assert.equal(z%1,home?0:.5)
        assert.equal(y,center)
        assert.ok(y>m.sea)
        if(home)assert.ok(m.mass.filter(([,a,,b])=>Math.hypot(a-x,b-z)<15).length>=4)
        const span=home?10:3.5
        for(let j=Math.floor(z-span);j<=z+span;j++) {
            for(let k=Math.floor(x-span);k<=x+span;k++) assert.equal(at(k,j),y,name)
        }
        for(const [,a,,b] of sites.slice(0,i))assert.ok(Math.max(Math.abs(x-a),Math.abs(z-b))>=5,name)
    }
    const lookup=new Map()
    for(const {row:[key,x,y,z],type,graph,links} of m.hints) {
        assert.ok(!names.has(key),key)
        names.add(key)
        assert.ok(x>0&&x<n&&z>0&&z<n,key)
        if(!graph)continue
        assert.ok(links.size>0&&!links.has(key),key)
        if (type==='Water Path Node') assert.ok(at(x,z)<m.sea)
        else assert.equal(at(x,z),center,key)
        lookup.set(key,{x,y,z,graph,links})
    }
    const seen=new Set(),q=[...lookup].filter(([,node])=>node.graph==='DefaultLand').slice(0,1)
    for(const [key,node] of q) {
        if(seen.has(key))continue
        seen.add(key)
        for(const to of node.links)q.push([to,lookup.get(to)])
    }
    assert.ok(seen.size>=p.slots*2)
    for (const [,x,,z] of m.starts) {
        assert.ok([...seen].some(k=>lookup.get(k).x===x&&lookup.get(k).z===z))
    }
    for(const [key,a] of lookup) {
        if(a.graph==='DefaultLand')assert.ok(seen.has(key))
        for(const name of a.links) {
            const b=lookup.get(name)
            assert.equal(a.graph,b.graph)
            assert.ok(b.links.has(key))
            if(a.graph!=='DefaultLand'&&a.graph!=='DefaultWater2')continue
            const d=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z))
            for(let t=0;t<=d;t++) {
                const y=at(a.x+(b.x-a.x)*t/d,a.z+(b.z-a.z)*t/d)
                if(a.graph==='DefaultLand')assert.equal(y,center,key)
                else assert.ok(y<m.sea,key)
            }
        }
    }
}

test('every new layout has its own terrain, flat deposits and a connected dry route between all seats',()=>{
    const terrain=new Set()
    for(const p of atlas) {
        try {
            const m=world(p)
            checkField(p,m)
            const hash=createHash('sha256').update(m.floor).digest('hex')
            assert.ok(!terrain.has(hash))
            terrain.add(hash)
        } catch(e){throw new Error(p.id+' '+e.message,{cause:e})}
    }
})
