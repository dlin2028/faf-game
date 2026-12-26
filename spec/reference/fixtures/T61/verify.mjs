import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

const editions = [
  ['sim-11', 'T33', '4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7'],
  ['sim-26', 'T52', '8dc8f37c536edccc310f03dde8c78f0783ef52ad655dffad216f737c5b509bab']
]
const roles = ['server','reader']
const totals = ['server_11','reader_11','server_26','reader_26']
const operation = ['group','kind','operation','reason','context']
const definition = ['code',...operation,'actor','key']
const identity = ['edition','case','field','order','manifest_sha256','match_sha256','replay_sha256','last','winner','built','verdict']
const schema = {
  codes: [...definition,...totals],
  operations: [...operation,...totals],
  counts: ['case','code',...totals],
  roles: [...identity,'server','reader','same_total','same_counts','same_order','reader_prefix','common','server_suffix'],
  order: ['edition','case','role','codes']
}
const groups = ['preferences','missingMesh','selector','checksum','aiFault','locationLookup','discardedObject','otherFault','otherWarning']
const values = (row,keys)=>keys.map(k=>row[k])
const digest = rows=>createHash('sha256').update(JSON.stringify(rows)).digest('hex')
const zeros = ()=>[0,0,0,0]

function read(name) {
  const text=readFileSync(new URL(name+'.tsv',import.meta.url),'utf8').replaceAll('\r\n','\n')
  assert.ok(text.endsWith('\n'),name)
  const [header,...lines]=text.slice(0,-1).split('\n')
  const keys=header.split('\t')
  assert.equal(new Set(keys).size,keys.length,name)
  if(schema[name])assert.deepEqual(keys,schema[name])
  return lines.map(line=>{
    const row=line.split('\t')
    assert.equal(row.length,keys.length,name)
    return Object.fromEntries(keys.map((k,i)=>[k,row[i]]))
  })
}

export function load() {
  return Object.fromEntries(Object.keys(schema).map(name=>[name,read(name)]))
}

function expand(row,codes,total) {
  const events=[]
  for(const token of row.codes.split(',')){
    assert.match(token,/^[1-9]\d*(?:\*[1-9]\d*)?$/)
    const [key,n='1']=token.split('*')
    const code=codes[+key-1]
    assert.equal(code?.code,key,'unknown code')
    assert.ok(events.length+(+n)<=total,'excess events')
    for(let i=0;i<+n;i++)events.push(code)
  }
  assert.equal(events.length,total,'missing events')
  return events
}

function comparison(server,reader) {
  const sameTotal=server.length===reader.length
  const sameOrder=sameTotal && server.every((code,i)=>code===reader[i])
  const sorted=events=>events.map(e=>e.code).sort().join(',')
  const sameCounts=sameTotal && sorted(server)===sorted(reader)
  assert.deepEqual(reader.slice(0,2).map(c=>c.operation),['read-preferences','initialize-preferences'])
  const rest=reader.slice(2)
  assert.ok(rest.every((code,i)=>code===server[i]),'role order after preferences')
  const suffix=server.slice(rest.length)
  assert.ok(suffix.every(c=>c.operation==='OnNotAdjacentTo'),'unexpected server suffix')
  return [server.length,reader.length,sameTotal,sameCounts,sameOrder,2,rest.length,suffix.length].map(String)
}

export function verify(data) {
  const {codes,operations,counts,roles:fields,order}=data
  assert.deepEqual(Object.keys(data),Object.keys(schema))
  for(const [name,rows] of Object.entries(data)){
    for(const row of rows)assert.deepEqual(Object.keys(row),schema[name])
  }
  assert.equal(fields.length,108)
  assert.equal(order.length,216)
  assert.equal(digest(fields.map(r=>values(r,identity))),'d879aab25b04b3cf2b3d38136c86ef50bf2a65abb60c524aa89dcddc1762582a','completed games')
  assert.equal(digest(codes.map(r=>values(r,definition))),'434fc972260e9a157133d718cf48a150c2dc9ed1de26d468d1774ae638cb687f','screened definitions')

  const reports=editions.map(([,trial])=>{
    const fresh=read('../'+trial+'/fresh')
    const warnings=read('../'+trial+'/fresh-warnings')
    assert.equal(fresh.length,54)
    assert.equal(warnings.length,108)
    return {fresh,warnings}
  })
  const all=codes.map(zeros)
  const byField=[]
  let games=0
  for(let n=1;n<=54;n++){
    const id='A'+String(n).padStart(2,'0')
    const local=codes.map(zeros)
    for(const [i,[edition,,manifest]] of editions.entries()){
      const {fresh,warnings}=reports[i]
      const row=fields[games]
      const source=fresh.find(r=>r.case===id)
      assert.ok(source)
      assert.deepEqual(values(row,identity),values({...source,edition,manifest_sha256:manifest},identity))
      const streams=roles.map((role,j)=>{
        const record=order[2*games+j]
        assert.deepEqual([record.edition,record.case,record.role],[edition,id,role])
        const receipt=warnings.find(w=>w.case===id && w.role===role)
        assert.ok(receipt)
        assert.deepEqual(Object.keys(receipt),['case','role','total',...groups])
        const events=expand(record,codes,+receipt.total)
        const observed=Object.fromEntries(groups.map(g=>[g,0]))
        for(const event of events){
          observed[event.group]++
          local[event.code-1][2*i+j]++
          all[event.code-1][2*i+j]++
        }
        assert.deepEqual(groups.map(g=>String(observed[g])),values(receipt,groups),'retained groups')
        return events
      })
      assert.deepEqual(values(row,schema.roles.slice(identity.length)),comparison(...streams),'role comparison')
      games++
    }
    for(const [j,counts] of local.entries()){
      if(counts.some(Boolean))byField.push([id,codes[j].code,...counts.map(String)])
    }
  }
  assert.deepEqual(counts.map(Object.values),byField,'per-field counts')
  const byOperation=new Map([['-\tunclassified\t-\tunknown\t-',zeros()]])
  for(const [j,code] of codes.entries()){
    assert.deepEqual(values(code,totals),all[j].map(String),'code totals')
    const key=values(code,operation).join('\t')
    if(!byOperation.has(key))byOperation.set(key,zeros())
    for(const [k,value] of all[j].entries())byOperation.get(key)[k]+=value
  }
  const expected=[...byOperation.keys()].sort().map(k=>[...k.split('\t'),...byOperation.get(k).map(String)])
  assert.deepEqual(operations.map(Object.values),expected,'operation totals')
  assert.equal(digest(order.map(Object.values)),'9f36399fde7eb2d707d645350677b06940842647a4240e356c3ba0a179230663','observed order')
  return {games,logs:order.length,events:all.flat().reduce((sum,n)=>sum+n,0)}
}
