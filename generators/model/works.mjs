import { alloy, iron, light, paint, sides, turn } from './forge.mjs'

function pad({ block, cylinder, first, detail, style, kind }) {
  if (style === 1 || style === 3) {
    cylinder([0,.008,0],[0,.164,0],.511,iron,0,.94,alloy,style===1 ? 12 : 8)
    cylinder([0,.161,0],[0,.227,0],.438,paint,0,.97,paint,10)
  } else {
    block([0,.076,0],[.98,.142,.972],iron,0,.937,.181,[0,0],alloy)
    block([0,.169,0],[.864,.089,.841],paint,0,.89,.183)
  }
  const pontoon = first('pontoon')
  for (const x of sides) for (const z of sides) {
    block([x*.36,.135,z*.36],[.221,.245,.211],paint,pontoon,.821,.2,[0,0],alloy)
    if (detail)
      block([x*.36,.264,z*.36],[.13,.025,.065],kind==='wall' ? iron : light,pontoon,.87,.1)
  }
}

function extractor(g) {
  const { block, cylinder, beam, first, style, bones, detail, id } = g
  const core = first('panel') || first('rotor')
  const tier = id.endsWith('1302') ? 3 : id.endsWith('1202') ? 2 : 1
  const reach = [.316,.353,.327,.298][style]
  cylinder([0,.133,0],[0,.364,0],.392,iron,0,.831,alloy,style===1 ? 14 : 8)
  cylinder([0,.318,0],[0,.551,0],.241,paint,0,.861,iron,10)
  cylinder([0,.464,0],[0,.831,0],.109,alloy,core,.915,light,10)
  cylinder([0,.607,0],[0,.68,0],.14,light,core,.887,alloy,10)
  for (const s of sides) {
    const x=s*reach
    block([x,.363,0],[.193,.421,.487],paint,0,.614,.182,[0,-.032],alloy)
    beam([x,.401,0],[x*.823,.904,-.032],.112,.12,iron,0,.74,.143,alloy)
    cylinder([x*.81,.443,-.15],[x*.753,.812,-.113],.049,alloy,0,.614,light,8)
    beam([x*.821,.846,-.013],[x*.351,.931,.013],.143,.163,paint,core,.961,.152,alloy)
    if (detail) for(let n=0;n<tier;++n) {
      const y = .265+.081*n
      block([x,y,.197],[.121,.039,.096],light,0,.871,.073)
    }
    if (style===3 || tier===3)
      beam([x,.445,-.084],[x*1.31,.811,-.176],.101,.195,alloy,0,.196,.238,light)
  }
  if (style===1)
    cylinder([0,.792,0],[0,.915,0],.247,paint,core,.746,alloy,12)
  block([0,.901,.036],[.333,.124,.307],iron,core,.837,.187,[0,.035],paint)
  block([0,.966,.069],[.158,.062,.172],alloy,core,.81,.231,[0,0],light)
  if (tier>1) for (const s of sides)
    cylinder([0,.142,s*.338],[0,.392,s*.277],.092,paint,0,.821,light,8)
}

function storage(g) {
  const { block, cylinder, first, detail, id } = g
  const rotor = first('rotor') || first('panel')
  const n = id.endsWith('1105') ? 2 : 3
  for (let i=0;i<n;i++) {
    const x = .761*((i+.5)/n-.5)
    block([x,.511,0],[.69/n,.701,.739],paint,0,.861,.15,[0,-.029])
    block([x,.801,0],[.681/n,.211,.751],alloy,0,.837,.176,[0,0],paint)
    block([x,.871,.044],[.391/n,.102,.438],iron,0,.812,.13,[0,0],light)
    if (detail) for (const s of sides)
      block([x,.512,s*.339],[.22/n,.395,.132],iron,0,.915,.135)
  }
  for(const s of sides)
    cylinder([.354*s,.174,.321],[.354*s,.697,.298],.071,iron,rotor,.817,light,8)
}

function reactor(g) {
  const { block, cylinder, beam, first, style, bones, detail, seed, kind, id } = g
  const core = first('rotor') || first('panel')
  const supports = (style===1 ? 3 : style===2 ? 6 : 4)
  // T314. The two independent rings detach in order. Each midpoint
  // must include the joint origin after the inverse bind transform.
  const housing = g.detachable
  const ring = (slot,low,high,z,radius,side,cap,segments) => {
    const point = y => [0,y/g.dims[1],z/g.dims[2]]
    cylinder(point(low),point(high),radius,side,slot,.9,cap,segments)
  }
  const panels = bones.filter(b => b.role === 'panel' && b.i !== core)
  const height = .917
  cylinder([0,.15,0],[0,.451,0],.351,iron,0,.814,alloy,12)
  cylinder([0,.422,0],[0,height-.015,0],.206,light,0,1.04,alloy,12)
  if (housing) ring(1,6.81,8.5,2.8e-6,.286,iron,paint,12)
  else cylinder([0,height-.097,0],[0,height,0],.286,iron,core,.832,paint,12)
  cylinder([0,height-.015,0],[0,height+.068,0],.181,alloy,core,.74,light,10)
  for (let j=0;j<supports;++j) {
    const angle = turn * j/supports + (style===0 ? Math.PI/4 : 0)
    const x = Math.cos(angle), z = Math.sin(angle)
    const owner = housing && panels[j]?.i===3 ? 0 : panels[j]?.i ?? 0
    beam([x*.341,.14,z*.341],[x*.278,height-.183,z*.278],
      .178,.201,paint,owner,.747,.195,alloy)
    block([x*.265,height-.176,z*.265],[.152,.067,.147],alloy,owner,.81,.19)
    if (detail) {
      cylinder([x*.408,.15,z*.408],[x*.361,height-.321,z*.361],.041,iron,owner,.835,light,8)
      cylinder([x*.282,height-.172,z*.282],[x*.284,height-.127,z*.284],.048,paint,owner,.72,light,6)
    }
  }
  if (/1102|1301/.test(id)) {
    for (const s of sides) for (let j=0;j<3;++j)
      block([s*.409,.283,-.198+.198*j],[.103,.343,.146],alloy,0,.754,.11,[0,0],iron)
  } else if (seed%3===1) {
    if (housing) ring(3,8.46,9.840002,4.37e-6,.113,paint,light,8)
    else cylinder([0,.937,0],[0,1.003,0],.089,paint,core,.832,light,8)
  }
  if (style===0) {
    const second = bones.filter(b=>b.role==='rotor')[1]?.i ?? core
    for (const s of sides) {
      beam([s*.311,.591,-.095],[s*.311,.591,.095],.073,.095,alloy,housing ? 0 : second)
      block([s*.214,.843,0],[.161,.116,.492],paint,second,.762,.151,[0,0],alloy)
    }
  } else if (style===1) {
    cylinder([0,.531,0],[0,.559,0],.296,alloy,0,.984,light,14)
    cylinder([0,.662,0],[0,.691,0],.287,alloy,0,.992,light,14)
  } else if (style===2) {
    for(const s of sides)
      beam([s*.33,.212,-.181],[s*.14,.963,-.225],.153,.109,paint,0,.472,.146,iron)
  } else {
    for(const s of sides)
      beam([s*.334,.331,.063],[s*.391,.971,-.187],.144,.153,alloy,0,.213,.183,light)
  }
}

function relay(g) {
  const { block, beam, cylinder, first, style, kind, detail } = g
  const rotor = first('rotor') || first('panel')
  cylinder([0,.135,0],[0,.31,0],.355,iron,0,.752,alloy,10)
  cylinder([0,.296,0],[0,.757,0],.176,paint,0,.527,iron,8)
  if (kind === 'radar') {
    for (const s of sides) {
      beam([s*.264,.141,0],[s*.095,.51,0],.086,.122,alloy,0,.745)
      beam([0,.741,0],[s*.397,.853,.082],.149,.292,paint,rotor,.824,.19,alloy)
      beam([s*.065,.719,.074],[s*.381,.823,.155],.04,.064,light,rotor,.825)
      if (detail) beam([s*.38,.834,.09],[s*.429,.947,.12],.069,.043,iron,rotor,.67,.16,light)
    }
    cylinder([0,.749,0],[0,.989,0],.061,iron,rotor,.55,light,8)
  } else {
    const n = style + 3
    for (let j=0;j<n;++j) {
      const x = Math.sin(turn*j/n), z = Math.cos(turn*j/n)
      beam([.325*x,.159,.325*z],[.362*x,.536,.362*z],.143,.166,paint,0,.85)
      beam([.362*x,.536,.362*z],[.247*x,.911,.247*z],.132,.14,alloy,0,.46,.19,light)
    }
    cylinder([0,.617,0],[0,.806,0],.091,light,rotor,2.1,alloy,10)
    cylinder([0,.805,0],[0,.971,0],.191,paint,rotor,.314,light,10)
  }
}

function factory(g) {
  const { block, beam, cylinder, detail, first, id } = g
  const gantry = first('panel')
  block([0,.17,.063],[.639,.107,.794],iron,0,.982,.074)
  for (const s of sides) {
    block([s*.38,.29,0],[.231,.35,.879],paint,0,.822,.17,[0,-.032])
    block([s*.379,.595,-.211],[.207,.632,.339],alloy,gantry,.75,.21,[0,-.066],paint)
    beam([s*.38,.876,-.27],[s*.29,.884,.326],.149,.123,paint,gantry,.77,.22,light)
    block([s*.252,.296,.04],[.041,.046,.639],light,0,.915,.15)
    if (detail) {
      for (let n=0;n<4;++n)
        block([s*.375,.482,-.055+n*.107],[.142,.09,.07],iron,0,.781,.18)
      cylinder([s*.379,.891,-.21],[s*.38,.996,-.237],.048,iron,gantry,.623,light,8)
    }
  }
  if (id.endsWith('0304'))
    block([0,.911,-.257],[.861,.137,.168],paint,gantry,.94,.137,[0,0],alloy)
  else
    block([0,.493,-.356],[.699,.59,.194],iron,gantry,.844,.137,[0,0],paint)
}

export function works(g) {
  const { block, cylinder, beam, kind, seed, detail, style, first } = g
  pad(g)
  switch (kind) {
    case 'factory': return factory(g)
    case 'reactor': return /110[56]/.test(g.id) ? storage(g) : reactor(g)
    case 'extractor': return extractor(g)
    case 'radar':
    case 'field': return relay(g)
    case 'defense': {
      cylinder([0,.143,0],[0,.602,0],.33,paint,0,.773,alloy,8+style)
      cylinder([0,.57,0],[0,.683,0],.214,iron,0,1.122,alloy,10)
      for (const s of sides)
        block([s*.253,.483,0],[.143,.197,.288],paint,first('panel'),.872,.162,[0,-.026],alloy)
      if (!g.mounts.length) {
        block([0,.769,0],[.629,.382,.629],paint,first('panel'),.802,.21)
        for (const x of sides) for (const z of sides)
          cylinder([x*.134,.948,z*.134],[x*.134,.983,z*.134],.074,iron,0,.742,light,8)
      }
      if (detail) for (const s of sides)
        block([s*.312,.34,0],[.132,.372,.383],alloy,0,.551,.207,[0,-.023],light)
      break
    }
    case 'wall':
      block([0,.477,0],[.926,.737,.878],paint,0,.811,.157,[0,0],alloy)
      if (style===1) {
        cylinder([0,.737,0],[0,.946,0],.486,alloy,0,.742,paint,8)
        cylinder([0,.921,0],[0,.991,0],.189,iron,0,.934,light,8)
      } else for (const s of sides) {
        if (style===2) {
          beam([s*.321,.39,-.311],[s*.111,.942,.311],.193,.213,iron,0,.891,.169,light)
          block([s*.282,.909,-.205],[.241,.159,.349],alloy,0,.881,.171,[0,0],paint)
        } else if (style===3) {
          block([s*.394,.525,0],[.174,.851,.913],alloy,0,.776,.147,[-s*.239,0],paint)
          block([s*.146,.959,0],[.091,.052,.611],light,0,.893,.081)
        } else {
          block([s*.197,.861,0],[.367,.246,.901],iron,0,.881,.079,[0,0],paint)
          block([s*.386,.47,0],[.12,.657,.905],alloy,0,.957,.097)
          block([s*.299,.976,0],[.091,.043,.562],light,0,.898,.079)
        }
      }
      break
    default: {
      const stories = 2+seed%5
      for (let j=0;j<stories;++j) {
        const w = .811-j*.036
        block([0,.179+(j+.5)*.794/stories,0],[w,.78/stories,w*.841],j%2 ? paint : alloy,0,.943,.142)
        block([0,.179+(j+.88)*.794/stories,0],[w*.992,.091/stories,w*.84],light,0,.97,.147)
      }
      block([0,.962,-.059],[.286,.076,.331],iron,0,.853,.191,[0,0],paint)
    }
  }
}
