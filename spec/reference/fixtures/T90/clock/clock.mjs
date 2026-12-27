import assert from 'node:assert/strict'

// Accept any ordering of concurrent workers on one tick.
export function schedule(records) {
  const expected = new Map()
  const add = (event,tick,label,n) => expected.set([event,label,n].join('|'), tick)
  add('begin',5,'clock',0)
  for (let step = 1; step <= 13; step++) add('pulse',5+step,'clock',step)
  add('end',18,'clock',13)
  for (const [start,ends] of [[5,[[2,6],[3,7],[4,8],[5,9]]], [11,[[2,12],[3,13],[4,14],[5,15],[7,17]]]]) {
    for (const [n,finish] of ends) {
      add('start',start,start,n)
      add('finish',finish,start,n)
    }
  }
  const intervals = []
  let last = 0
  for (const {line,event,tick,label,fields} of records) {
    const key = [event,label,...fields].join('|')
    const wanted = expected.get(key)
    if (wanted === undefined || tick !== wanted || tick < last || event === 'end' && expected.size !== 1) {
      throw Error('First clock discrepancy at line ' + line + '. Observed ' + key + ' at ' + tick +
        '. Expected ' + (wanted === undefined ? 'a unique scheduled event' : 'tick ' + wanted + ' in order'))
    }
    expected.delete(key)
    last = tick
    if (event === 'finish') intervals.push([Number(label),Number(fields[0]),tick-Number(label)])
  }
  assert.equal(expected.size,0,'Missing clock events ' + [...expected.keys()].join(', '))
  const delays = intervals.filter(([, , elapsed]) => elapsed === 3).map(([, n]) => n)
  assert.deepEqual(delays,[4,4], 'The two starts must give the same unique delay')
  return {observations:'clock-as-predicted', intervals, rows:records.length, setupWait:delays[0]}
}
