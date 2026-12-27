import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const fields = Array.from({ length: 54 }, (_, i) => 'A' + String(i + 1).padStart(2, '0'));
const sim30 = '166329b5477172a5136a92857a6bca5661dc4e4d9259612e83e2dd2ae6066de4';
const sim31 = 'dbc98c041dc17fca719889d3259f04a617d1b89624782fc21edf2c8a38e2b394';
const checks = beat => Math.floor(beat / 50) + 1;
const sum = numbers => numbers.reduce((a, b) => a + b, 0);

function table(path, keys = fields, tag = row => row.case) {
  const [header, ...lines] = readFileSync(new URL(path + '.tsv', import.meta.url), 'utf8').replace(/\r?\n$/, '').split(/\r?\n/);
  const names = header.split('\t');
  assert.equal(new Set(names).size, names.length, path);
  assert.equal(lines.length, keys.length, path);
  const rows = lines.map(line => {
    const cells = line.split('\t');
    assert.equal(cells.length, names.length, path);
    assert.ok(cells.every(Boolean), path);
    const values = cells.map(s => /^(0|[1-9]\d{0,9})$/.test(s) ? Number(s) : s);
    const row = Object.fromEntries(names.map((name, i) => [name, values[i]]));
    return [tag(row), row];
  });
  const index = Object.fromEntries(rows);
  assert.deepEqual(Object.keys(index).sort(), [...keys].sort(), path);
  return index;
}

function expect(row, values) {
  for (const [key, value] of Object.entries(values)) {
    assert.equal(row[key], value, row.case + ' ' + key);
  }
}

const prior = table('../T71/fresh');
const oldRuns = table('../T71/runs');
const oldOutcomes = table('../T71/outcome');
const fresh = table('fresh');
const runs = table('runs');
const outcomes = table('outcome');
const comparisons = table('compare');

test('every sim-31 recording has its own identity and the same request and run tag as T71', () => {
  const captures = new Set();
  const tags = new Set();
  for (const id of fields) {
    const f = fresh[id], p = prior[id], r = runs[id], o = outcomes[id], old = oldOutcomes[id];
    expect(f, { field: p.field, match_sha256: p.match_sha256, seats: p.seats, order: p.order, built: p.built });
    expect(r, { group: oldRuns[id].group, label: oldRuns[id].label, limit: oldRuns[id].limit,
      watchdog: oldRuns[id].watchdog, boundary: '-' });
    tags.add(r.group + '/' + r.label);
    expect(old, { group: r.group, label: r.label, capture_sha256: p.replay_sha256, manifest_sha256: sim30 });
    expect(o, { group: r.group, label: r.label, capture_sha256: f.replay_sha256, manifest_sha256: sim31 });
    for (const hash of [f.replay_sha256, p.replay_sha256]) {
      assert.match(hash, /^[0-9a-f]{64}$/);
      captures.add(hash);
    }
    assert.equal(o.capture_bytes - old.capture_bytes,
      7 * (f.advances - p.advances) + 23 * (f.reports - p.reports), id);
  }
  assert.equal(tags.size, 54);
  assert.equal(captures.size, 108);
});

test('strict playback counts each missing live report and each stored post-result report', () => {
  const missing = ['A02', 'A04', 'A17', 'A32', 'A34', 'A35', 'A42', 'A46', 'A47', 'A48'];
  const extra = ['A39'];
  const flipped = [];
  for (const id of fields) {
    const f = fresh[id], r = runs[id], o = outcomes[id];
    const live = checks(f.last);
    const covered = live - Number(missing.includes(id));
    const stored = covered + Number(extra.includes(id));
    const pass = covered === live && stored === live;
    expect(f, { live_states: f.last + 1, live_checks: live, tail_states: 2,
      tail_checks: checks(f.last + 2) - live, first_state: '-', first_check: '-', changed_states: 0,
      changed_checks: 0, covered, reports: stored, missing: covered < live ? 50 * (live - 1) : '-',
      extra: stored > live ? 50 * live : '-', duplicate: '-', outOfOrder: '-', different: '-',
      wrongSource: '-', badTiming: '-', verdict: pass ? 'pass' : 'incomplete' });
    expect(o, { frames: f.last + 3, reader_beats: f.last + 3, end: f.last, result_checks: 'true',
      strict: String(pass), combined: String(pass) });
    if (f.verdict !== prior[id].verdict) flipped.push(id);
    const lastLag = r.last_report_after - (stored - 1) * 50;
    assert.ok(f.advances > f.last && f.advances <= r.limit && r.last_report_after <= f.advances, id);
    assert.ok(r.report_lag_min === 0 && r.same_beat_reports > 0 && r.same_beat_reports < stored, id);
    assert.ok(lastLag >= 0 && lastLag <= r.report_lag_max && r.report_lag_max > 0, id);
    assert.ok(r.server_ms > 0 && r.reader_ms > 0 && Math.max(r.server_ms, r.reader_ms) <= r.watchdog * 1000, id);
  }
  assert.deepEqual(flipped, ['A31', 'A35', 'A38', 'A42', 'A46']);
  assert.deepEqual(['live_states', 'live_checks', 'tail_checks', 'reports', 'covered', 'advances']
    .map(key => sum(fields.map(id => fresh[id][key]))), [615796, 12344, 4, 12335, 12334, 615879]);
  assert.equal(sum(fields.map(id => runs[id].same_beat_reports)), 568);
  assert.equal(Math.max(...fields.map(id => runs[id].report_lag_max)), 85);
});

test('the end beat and advance count alone do not determine whether the last report survives', () => {
  for (const [id, last, advances, oldReport, newReport] of [
    ['A31', 10011, 10012, 9964, 10005],
    ['A46', 9467, 9468, 9466, 9408],
  ]) {
    expect(prior[id], { last, advances });
    expect(fresh[id], { last, advances });
    expect(oldRuns[id], { last_report_after: oldReport });
    expect(runs[id], { last_report_after: newReport });
    assert.notEqual(prior[id].missing, fresh[id].missing, id);
  }
});

test('reader outcome files and all terminal army results agree even on rejected recordings', () => {
  const seats = fields.flatMap(id => prior[id].order.split(',').map(army => id + '/' + army));
  const key = row => row.case + '/' + row.army;
  const armies = table('armies', seats, key);
  assert.deepEqual(armies, table('../T71/armies', seats, key));
  let wins = 0;
  for (const id of fields) {
    const f = fresh[id], o = outcomes[id], old = oldOutcomes[id];
    expect(o, { lanes_sha256: old.lanes_sha256, lanes_bytes: old.lanes_bytes, dump_sha256: old.dump_sha256,
      dump_bytes: old.dump_bytes, sync_bytes: old.sync_bytes });
    const roster = f.order.split(',').map(army => armies[id + '/' + army]);
    assert.equal(roster.length, f.seats, id);
    assert.equal(f.built.split(',').length, f.seats, id);
    const winners = roster.filter(a => a.result === 'victory 10');
    assert.ok(winners.length > 0, id);
    wins += winners.length;
    for (const a of roster) {
      assert.equal(a.team, a.army % 2 ? 2 : 3, id);
      if (a.result === 'victory 10') expect(a, { team: f.winner, beat: f.last - 30 });
      else expect(a, { result: 'defeat -10' });
      assert.ok(a.beat >= 0 && a.beat <= f.last, id);
    }
  }
  assert.deepEqual([seats.length, wins, sum(fields.flatMap(id => fresh[id].built.split(',').map(Number)))],
    [277, 138, 85217]);
});

test('both roles retain each warning category on each field', () => {
  const roles = ['server', 'reader'];
  const keys = fields.flatMap(id => roles.map(role => id + '/' + role));
  const key = row => row.case + '/' + row.role;
  const warnings = table('fresh-warnings', keys, key);
  assert.deepEqual(warnings, table('../T71/fresh-warnings', keys, key));
  for (const { case: id, role, total, ...counts } of Object.values(warnings)) {
    assert.equal(total, sum(Object.values(counts)), id + '/' + role);
    assert.equal(counts.selector, id === 'A29' ? 60 : 0, id);
  }
  assert.deepEqual(roles.map(role => sum(fields.map(id => warnings[id + '/' + role].total))), [2024, 2097]);
});

test('server comparisons distinguish the first mismatch, later agreement and unshared intervals', () => {
  const first = {
    A02: 8509, A03: 6506, A04: 7042, A05: 7763, A06: 8474, A07: 10463, A09: 6826, A11: 8105,
    A14: 7510, A17: 7966, A19: 7117, A22: 7610, A23: 7426, A26: 7361, A28: 8326, A30: 19040,
    A31: 8050, A33: 8045, A34: 7251, A35: 9825, A40: 7738, A43: 9020, A44: 8597, A45: 11457,
    A46: 8058, A48: 8095, A50: 9025, A52: 8541, A53: 7515, A54: 7976,
  };
  const laterMatches = { A07: [1673, 33], A14: [2383, 48], A40: [960, 19], A52: [6046, 121], A53: [1764, 35] };
  for (const id of fields) {
    const p = prior[id], f = fresh[id], c = comparisons[id];
    expect(f, { last: p.last, winner: p.winner });
    const beat = first[id];
    const check = beat === undefined ? undefined : 50 * Math.ceil(beat / 50);
    const [states, scheduled] = laterMatches[id] ?? [0, 0];
    expect(c, { prior: 'sim-30', prior_sha256: sim30, prior_replay: p.replay_sha256, match_sha256: f.match_sha256,
      old_end: p.last, new_end: f.last, old_win: p.winner, new_win: f.winner,
      live_states: f.last + 1, live_checks: checks(f.last), prior_states_only: 0,
      new_states_only: 0, prior_checks_only: 0, new_checks_only: 0,
      first_state: beat ?? '-', first_check: check ?? '-',
      changed_states: beat === undefined ? 0 : f.last + 1 - beat - states,
      changed_checks: check === undefined ? 0 : checks(f.last) - check / 50 - scheduled });
  }
  assert.deepEqual(['changed_states', 'changed_checks'].map(key => sum(fields.map(id => comparisons[id][key]))),
    [106117, 2123]);
});
