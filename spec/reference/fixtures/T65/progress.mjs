const float = Math.fround

function energyUse(tick, start, touching) {
  const base = tick>=9 && tick<=134 ? 6 : 0
  if (!start || tick<=start || tick>170) return base
  if (!touching || tick<=134) return base+20
  return float(tick===135 ? 19.168 : 19.584)
}

export function* progression({id,tick:start,name}) {
  const touching = name.endsWith('-0')
  const defense = id==='ueb4202'
  const storage = id==='ueb1105'
  let fraction = 0
  let health = 1
  for (let tick=5;tick<=185;tick++) {
    const building = tick>=8
    const neighbor = Boolean(start && tick>=start && tick<170)
    if (tick>=10 && fraction<1) {
      fraction = Math.min(1,float(fraction+float(.008)))
      health = Math.min(600,float(health+float(4.8)))
    }
    const active = touching && tick>=start && fraction===1
    yield {
      tick,
      main: building ? [fraction,health,storage && active && tick<=170 ? 25 : 20,0,0,0] : null,
      neighbor: neighbor ? [0,0,defense ? active ? float(195.84) : 200 : 0,0] : null,
      massUsage: tick>=9 && tick<=134 ? float(.6) : 0,
      energyUsage: energyUse(tick,defense ? start : 0,touching),
    }
  }
}
