import test from 'node:test'

for(const pass of ['a11','b11','a14','b14']) {
  test('T48 preserves the observed input, previous coverage and calls in '+pass,async()=>{
    await import('./validate-'+pass+'.mjs')
  })
}
