import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {gunzipSync,gzipSync} from 'node:zlib'

function input(name) {
  return readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
}
export function baseForms() {
  return {meshes:input('meshes.jsonl'), clips:input('clips.jsonl')}
}

function index(text,ext='') {
  const records=new Map()
  const source=text.replaceAll('\r\n','\n')
  assert(source.endsWith('\n') && !source.includes('\r'),'Expected newline-terminated records')
  let prior=''
  for (const line of source.slice(0,-1).split('\n')) {
    const record=JSON.parse(line)
    const id=record.path
    assert.match(id,/^(?:\/[a-z0-9_-]+)+\.sc[ma]$/)
    assert(!/\/(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\/|\.)/.test(id),'Reserved component '+id)
    assert(prior<id,'Unordered or duplicate design '+id)
    assert(id.endsWith(ext),'Wrong family '+id)
    let fields=id.endsWith('.scm') ? 'path scale detail joints parts' : 'path duration frames tracks'
    if (Object.hasOwn(record,'propBasis')) {
      assert.match(id,/^\/units\/(ueb2108|ueb4302|urb1201|xsb1101|xsb1201|xsb1301)\/\1_lod0\.scm$/)
      assert(record.detail===0 && Array.isArray(record.propBasis) && record.propBasis.length===record.joints.length,id)
      fields+=' propBasis'
    }
    assert.equal(Object.keys(record).join(' '),fields,id)
    records.set(id,line+'\n')
    prior=id
  }
  return records
}

function inventory({meshes,clips}) {
  return new Map([...index(meshes,'.scm'),...index(clips,'.sca')])
}

function sorted(records,ext='') {
  return [...records.keys()].filter(id=>id.endsWith(ext)).sort().map(id=>records.get(id)).join('')
}

export function applyChanges(base,changes) {
  const result=inventory(base)
  for(const [id,line] of index(changes)) {
    assert.notEqual(result.get(id),line,'Unchanged design '+id)
    result.set(id,line)
  }
  return {meshes:sorted(result,'.scm'),clips:sorted(result,'.sca')}
}

export function changesBetween(before,after) {
  const a=inventory(before), b=inventory(after)
  for(const [id,line] of a) {
    assert(b.has(id),'Design removed '+id)
    if(b.get(id)===line) b.delete(id)
  }
  return sorted(b)
}

export function compressChanges(text) {
  const rows=index(text)
  return Buffer.concat(Array.from(rows.values(),line=>gzipSync(line,{level:6})))
}

export function changesFor(name) {
  assert.match(name,/^sim-[1-9][0-9]*$/)
  if(Number(name.slice(4))<93) return input(name+'/changes.jsonl')
  const bytes=readFileSync(new URL(name+'/changes.jsonl.gz',import.meta.url))
  const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(gunzipSync(bytes))
  assert(text.endsWith('\n') && !text.includes('\r'),'Expected LF-terminated records')
  return text
}

export function edition(name=input('current.txt').trimEnd()) {
  const base=baseForms()
  if(name==='sim-20') return base
  const delta=changesFor(name)
  const files=applyChanges(base,delta)
  const totals=JSON.parse(input(name+'/edition.json'))
  assert.equal(totals.name,name)
  for(const [id,text] of Object.entries({changes:delta,...files})) {
    assert.equal(text.trimEnd().split('\n').length,totals[id].rows,id)
    assert.equal(createHash('sha256').update(text).digest('hex'),totals[id].sha256,id)
  }
  return files
}
