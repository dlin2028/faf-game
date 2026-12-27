import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { fields, table } from '../../../atlas/reproduction/common.mjs'
import { atlasLayout } from '../../../atlas/reproduction/atlas.mjs'
import { paint } from '../../../atlas/reproduction/painting.mjs'
import { terrain } from '../../../atlas/reproduction/format.mjs'
import { save, scenario, script } from '../../../atlas/reproduction/lua.mjs'

const sha = b => createHash('sha256').update(b).digest('hex')
const text = file => readFileSync(new URL(file + '.tsv', import.meta.url), 'utf8').replaceAll('\r\n','\n')
test('The nine tables match the screened evidence', () => {
    const files = ['access','comparisons','controls','histories','processes','reports','runs','tails','variants']
    assert.equal(sha(files.map(text).join('')), '8ffc0b29ba5c1648694f7cb8a3e64a8fecab7ab12129ced0899c10c9559a335f')
})
function rows(file) {
    const [header, ...lines] = text(file).trimEnd().split('\n')
    const names = header.split('\t')
    return lines.map(line => {
        const values = line.split('\t')
        assert.equal(values.length, names.length)
        return Object.fromEntries(names.map((name, i) => [name, values[i]]))
    })
}
const runs = rows('runs')
const byLabel = new Map(runs.map(r => [r.label, r]))
const variants = rows('variants')
const histories = rows('histories')
const grid = Array.from({ length: 16 }, (_, i) => Math.floor(i / 4) + String(i % 4))
const tags = [...grid, 'I1', 'I16', 'I6', 'S']
const roles = ['server', 'reader']
const expected = [
    ['EE00-00', 'EE02-00', 'EE16-00', 'EE18-00', 'DD63-00'],
    ['R-00', 'EE02-S', 'R-S'],
    ['EE18', 'DD63'].flatMap(r => grid.slice(1).map(v => r + '-' + v)),
    ['EE02-33', 'EE16-33', 'U-00', 'U-33', 'U-I1', 'U-I6', 'U-I16'],
]
const labels = expected.flat()
const checkOrder = data => assert.deepEqual(data.map(r => r.label), labels)
const field = fields.find(f => f.id === 'ferryman_steps')
atlasLayout(field)
const checkVariants = data => assert.deepEqual(data, tags.map(rebuild))

function rebuild(tag) {
    const { starts, Mass } = structuredClone(field)
    const [i, j] = tag.startsWith('I') ? '33' : tag === 'S' ? '00' : tag
    const place = (m, [x, z]) => Object.assign(m, { x, z })
    place(Mass[29], [[442.5,317.5],[439.5,314.5],[442.5,316.5],[445.5,314.5]][i])
    Mass[38].z = [144.5,139.5,138.5,137.5][j]
    if (tag === 'S') for (const k of [1, 5]) {
        const { x, z } = field.starts[6 - k]
        place(starts[k], [x, z])
    }
    if (['I1','I16'].includes(tag)) place(Mass[26], [95.5, 194.5])
    if (['I6','I16'].includes(tag)) place(Mass[41], [114.5, 353.5])
    const centers = [...starts, ...Mass, ...field.Hydrocarbon]
    for (const [k, { x, y, z }] of centers.entries()) {
        assert.equal(y, 22.5)
        assert(!centers.slice(k + 1).some(p => Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) < 6))
        const radius = k < 6 ? 10 : 3.5
        for (let a = x - radius; a <= x + radius; a++)
            for (let b = z - radius; b <= z + radius; b++) assert.equal(field.height[b * 513 + a], 2880)
    }
    const fifth = starts.map(p => Mass.map(m => {
        const x = Math.abs(p.x - m.x), z = Math.abs(p.z - m.z)
        return [x*x + z*z, Math.max(x, z)]
    }).sort((a, b) => a[0] - b[0])[4])
    return { variant: tag, save_sha256: sha(save({ ...field, starts, Mass })),
        fifth_squared: fifth.map(v => v[0]).join(','), fifth_max_offset: fifth.map(v => v[1]).join(',') }
}

test('Twenty private variants retain the A25 terrain and script', () => {
    const pin = table('fields').find(f => f.id === field.id)
    const original = [scenario(field), save(field), script, Buffer.concat(terrain(field, paint(field)))]
    assert.deepEqual(original.map(sha), ['scenario', 'save', 'script', 'terrain'].map(k => pin[k + '_sha256']))
    const changed = sha(scenario({ ...field, P: '/maps/t128_reach.v0001/t128_reach' }))
    checkVariants(variants)
    const ledger = variants.map(v => [v.variant, pin.terrain_sha256, changed, pin.script_sha256, v.save_sha256].join('\t'))
    assert.equal(sha(ledger.join('\n') + '\n'), 'e3eae68993576aed9c635e7faf7de11a49fcd4bbf4f731769cafabab5f313b5f')
})

function count(r, rule) {
    const [roster, tag] = r.label.split('-')
    const seats = { EE00: [], EE02: [2], EE16: [5], EE18: [2,5], DD63: [2,5], R: [6], U: [1,2,3,4,5,6] }
    const v = variants.find(v => v.variant === (rule === 'fixed' && tag !== 'S' ? '00' : tag))
    const square = rule === 'square'
    const distances = (square ? v.fifth_max_offset : v.fifth_squared).split(',').map(Number)
    return seats[roster].filter(i => distances[i - 1] < (square ? 30 : 900)).length
}
function verifyCounts(r, role) {
    const faults = +r[role + '_faults'], warnings = +r[role + '_build']
    assert.equal(faults, count(r, 'fixed'), 'fixed fault count')
    assert.equal(warnings, 2 * faults, 'build warning count')
}
test('Forecasts and outcomes use the scheduled cases and separate roles', () => {
    checkOrder(runs)
    assert.deepEqual(runs.map(r => +r.stage), expected.flatMap((g, i) => g.map(() => i + 1)))
    const spatial = runs.filter(r => /^(EE02|R)-(00|S)$/.test(r.label))
    assert.deepEqual(spatial.map(r => +r.seat_only), [1,0,1,0])
    assert.equal(byLabel.get('EE02-33').seat_only, '1')
    for (const role of roles) {
        const f = r => +r[role + '_faults']
        const w = r => +r[role + '_build']
        runs.forEach(r => verifyCounts(r,role))
        assert.deepEqual(spatial.map(f), [1,0,0,1])
        assert.deepEqual([runs.filter(f).length, runs.reduce((n,r) => n + f(r), 0), runs.reduce((n,r) => n + w(r), 0)], [42,79,158])
        for (const [rule, scores] of Object.entries({ circle:[34,16,16], square:[39,24,24], fixed:[45,45,45] })) {
            runs.forEach(r => assert.equal(+r[rule], count(r, rule)))
            assert.deepEqual([runs.filter(r => !!f(r) === !!+r[rule]).length,
                runs.filter(r => f(r) === +r[rule]).length, runs.filter(r => w(r) === 2 * r[rule]).length], scores)
        }
    }
})

function history(r) {
    const h = histories.find(x => x.history === r.history)
    return { states: [r.state_0, ...h.states_1_to_233.split(',')], checks: h.checks_0_to_200.split(',') }
}
function compare(group, left, right) {
    const a = byLabel.get(left), b = byLabel.get(right)
    function changes(key, step) {
        const x = history(a)[key], y = history(b)[key]
        const at = x.flatMap((s,i) => s === y[i] ? [] : [i * step])
        return [at[0] ?? '-', at.at(-1) ?? '-', at.length]
    }
    const ai = a.ai.split(',').filter((name,i) => name !== b.ai.split(',')[i]).length
    return [group, left, right, ...changes('states',1), ...changes('checks',50), ai,
        ...roles.flatMap(k => [b[k+'_faults'] - a[k+'_faults'], b[k+'_build'] - a[k+'_build']])].map(String)
}
test('The four spatial contrasts differ from the 55 marker contrasts', () => {
    const edges = []
    for (const r of ['EE02','R']) edges.push(compare('spatial', r + '-00', r + '-S'))
    for (const m of ['00','S']) edges.push(compare('spatial', 'EE02-' + m, 'R-' + m))
    for (const r of ['EE18','DD63']) for (let i = 0; i < 4; i++) for (let j = 1; j < 4; j++) {
        edges.push(compare(r+'-029', r+'-0'+i, r+'-'+j+i), compare(r+'-038', r+'-'+i+'0', r+'-'+i+j))
    }
    for (const r of ['EE02','EE16']) edges.push(compare('held', r + '-00', r + '-33'))
    edges.push(compare('U','U-00','U-33'))
    for (const [a,b] of [['33','I1'],['33','I6'],['I1','I16'],['I6','I16']]) edges.push(compare('additions','U-'+a,'U-'+b))
    assert.deepEqual(rows('comparisons').map(Object.values), edges)
    for (const e of edges.slice(4)) assert.equal(e.slice(3).join(','), '0,0,1,-,-,0,0,0,0,0,0')
})


const reports = rows('reports')
const tails = rows('tails')
const processes = rows('processes')
const digest = (samples, period) => sha(samples.map((x,i) => (period*i) + ' ' + x + '\r\n').join(''))
function recording(r, file) {
    const prior = file.prior.split(',').map(Number)
    const checks = history(r).checks
    assert.equal(prior.length, 5)
    assert.equal(prior[0], 0)
    const chunks = [Buffer.of(1,4,0,0)]
    let advances = 0
    const append = n => {
        assert(n >= advances && n <= 332)
        while (advances < n) { chunks.push(Buffer.of(0,7,0,1,0,0,0)); advances++ }
    }
    for (const [k,n] of prior.entries()) {
        append(n)
        assert(n >= k*50 && n - k*50 <= 127)
        assert.equal(+file.offsets.split(',')[k], +file.header_bytes + 4 + 7*n + 23*k)
        chunks.push(Buffer.of(3,23,0), Buffer.from(checks[k],'hex'), Buffer.of(50*k,0,0,0))
    }
    append(+file.advances)
    const bytes = Buffer.concat(chunks)
    assert.equal(sha(bytes), file.commands_sha256, 'command bytes')
    assert.equal(bytes.length + +file.header_bytes, +file.bytes)
}
function processRow(r, p, tail) {
    const { states, checks } = history(r)
    const live = p.role === 'server'
    const samples = live ? states : states.concat(tail)
    assert.equal(p.label, r.label)
    assert.equal(+p.last_beat, samples.length - 1)
    assert.equal(p.states_sha256, digest(samples, 1))
    assert.equal(p.checks_sha256, digest(checks, 50))
    assert.equal(+p.warnings, 7 + +r[p.role + '_faults'] + +r[p.role + '_build'])
    assert.deepEqual([p.status, p.ended, p.profile, p.other_fault], ['0','0','1','0'])
    assert.deepEqual([p.outcomes, p.desyncs, p.mismatches, p.crash], live ? ['0','-','-','-'] : ['-','0','0','0'])
}
test('Controls, role streams, reader tails and all five reports agree', () => {
    const access = rows('access')
    for (const list of [access,reports,tails]) checkOrder(list)
    assert.deepEqual(processes.map(p => p.role), labels.flatMap(() => roles))
    assert.equal(histories.length, 9)
    const controls = rows('controls')
    assert.deepEqual(controls.map(r => r.label), expected[0])
    for (const [i,r] of runs.entries()) {
        const { states, checks } = history(r)
        assert.equal(states.length, 234)
        assert.equal(checks.length, 5)
        assert.equal(r.ai.split(',').length, 6)
        const extra = tails[i].states_from_234.split(',')
        assert.equal(extra.length, +tails[i].count)
        assert.equal(234 + extra.length, +reports[i].advances + 3)
        for (const p of processes.slice(2*i,2*i+2)) processRow(r,p,extra)
        recording(r,reports[i])
        const a = access[i]
        assert.deepEqual([a.registrations,a.server_mounts,a.reader_mounts,a.open], ['5334','12','12','2'])
        if (i < 5) {
            const old = controls[i]
            for (const k of ['ai','server_faults','server_build','reader_faults','reader_build']) assert.equal(r[k],old[k])
            assert.equal(digest(states,1),old.states_sha256)
            assert.equal(digest(checks,50),old.checks_sha256)
            assert.notEqual(reports[i].replay_sha256,old.replay_sha256)
            assert.notEqual(reports[i].commands_sha256,old.commands_sha256)
        }
    }
    assert.equal(tails.reduce((n,t) => n + +t.count, 0), 568)
    assert.equal(reports.reduce((n,r) => n + +r.advances, 0), 10963)
    const groups = Object.values(Object.groupBy(reports,r => r.replay_sha256)).filter(g => g.length > 1)
    assert.deepEqual(groups.map(g => g.map(r => r.label)), [
        ['EE18-01','EE18-13','EE18-20','EE18-21','EE18-32'], ['EE18-03','EE18-23','EE18-30']])
    for (const g of groups) assert.equal(new Set(g.map(r => byLabel.get(r.label).state_0)).size,g.length)
})

test('Reject a repeated label, a reused save, a changed report and a crossed warning', () => {
    assert.throws(() => checkOrder([runs[1], ...runs.slice(1)]))
    const changed = structuredClone(variants)
    changed[1].save_sha256 = changed[0].save_sha256
    assert.throws(() => checkVariants(changed))
    assert.throws(() => recording(runs[0], { ...reports[0], commands_sha256: reports[1].commands_sha256 }), /command bytes/)
    const bad = { ...runs[1], server_faults:'2', server_build:'1' }
    assert.throws(() => verifyCounts(bad,'server'), /fixed fault count/)
    assert.throws(() => processRow(runs[0], { ...processes[0], outcomes: '-' }, []))
})
