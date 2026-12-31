// The observer uses %.17g with ties to even. Expand the screened words
// only in memory and check the independent writer digest for each arm.
export function decimal(bits){
  if(bits==='-')return bits
  const x=Buffer.from(bits,'hex').readFloatBE()
  if(!x)return Object.is(x,-0)?'-0':'0'
  const [long]=x.toExponential(50).split('e')
  const exp=+x.toExponential().split('e')[1]
  let [digits,e]=(exp< -4?x.toExponential(16):x.toPrecision(17)).split('e')
  if(/^-?\d\.\d{15}[02468]50+$/.test(long))digits=digits.slice(0,-1)+(+digits.at(-1)-1)
  if(digits.includes('.'))digits=digits.replace(/0+$/,'').replace(/\.$/,'')
  return e?digits+'e'+e[0]+e.slice(1).padStart(2,'0'):digits
}
