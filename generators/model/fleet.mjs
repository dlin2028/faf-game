import { hasExtendedWalk, hasWaterline } from '../../spec/inventory/edition.mjs'
import { alloy, iron, light, paint, sides } from './forge.mjs'

function carrierWeapons(g) {
  const { bones, dims, beam, block, cylinder } = g
  const at = slot => bones[slot].rest.map((v,i) => v/dims[i])
  for (const [yaw,barrel,...tips] of [[5,31,66,67],[10,36,70],[27,39,71,72],[30,42,75]]) {
    const [x,y,z] = at(yaw), [bx,by,bz] = at(barrel)
    const side = Math.sign(y)
    cylinder([x,side*.13,z],[x,y,z],.088,iron,bones[yaw].parent,.83,alloy,10)
    cylinder([x,y-side*.027,z],[x,y+side*.036,z],.077,paint,yaw,.94,alloy,12)
    block([x,by,bz],[.141,.077,.046],alloy,yaw,.81,.21)
    cylinder([bx-.062,by,bz],[bx+.062,by,bz],.035,iron,barrel,1,paint,10)
    for (const tip of tips) {
      const end = at(tip)
      const start = [end[0],by,bz]
      const half = start.map((p,i) => (p+end[i])/2)
      const radius = tips.length === 1 ? .021 : .011
      beam(start,half,radius*3,radius*3,paint,barrel,.83,.18,iron)
      cylinder(half,end,radius,alloy,barrel,.94,light,8)
    }
  }
  for (const [engine,pivot,tip] of [[8,34,68],[9,35,69],[28,40,73],[29,41,74]]) {
    const [x,y,z] = at(engine)
    beam([x*.48,-.031,z*.86],[x,y,z],.132,.16,iron,bones[engine].parent,.75)
    block([x,y+.013,z+.022],[.158,.206,.092],paint,engine,.79,.22,[0,0],alloy)
    block([x,y+.117,z+.019],[.086,.026,.062],alloy,engine,.86,.2)
    cylinder(at(pivot),at(tip),.059,iron,pivot,.83,light,10)
  }
}

export function turrets(g) {
  if (g.linked && g.id === 'uea0104' && hasExtendedWalk(g.edition)) return carrierWeapons(g)
  const { block, cylinder, beam, mounts, barrels, tips, kind, detail, style } = g
  const small = kind === 'air' || kind === 'ship'
  const multi = mounts.length > 1
  const w = small ? .17 : multi ? .286 : .473
  const h = small ? .12 : .207
  const depth = small ? .109 : .371
  for (const b of mounts) {
    const { i, name, p: [x,y,z] } = b
    if (kind==='mech' && name === 'Head') continue
    cylinder([x,y-h*.74,z],[x,y-h*.18,z],Math.min(w,depth)*.51,iron,b.collar ?? i,.95,alloy,10)
    if (style===1 && !small) {
      cylinder([x,y-.48*h,z],[x,y+.4*h,z],w*.49,paint,i,.84,alloy,12)
      cylinder([x,y+.389*h,z],[x,y+.694*h,z],w*.371,alloy,i,.653,paint,12)
    } else {
      block([x,y,z],[w,h,depth],paint,i,.77,[.14,.29,.17,.22][style],[0,-.015])
      block([x,y+h*.5,z-.012],[w*.59,h*.32,depth*.64],alloy,i,.81,.19,[0,-.009],paint)
    }
    if (detail) {
      block([x,y+h*.68,z+.006],[w*.43,h*.14,depth*.22],iron,i,.82,.23,[0,0],light)
      for (const s of sides)
        block([x+s*w*.459,y,z],[w*.167,h*.68,depth*.699],alloy,i,.84,.24)
    }
  }
  if (g.id==='uel0205') {
    cylinder([0,.678,.255],[0,.678,.359],.068,paint,4,.81,iron,8)
  }
  const guns = [...barrels,...mounts.filter(m => !barrels.some(b => b.parent === m.i))]
  for (const tip of tips) {
    if (!g.yaw.has(tip.i) && !g.pitch.has(tip.i)) continue
    const [x,y,z] = tip.p
    const radius = small ? .03 : .043
    cylinder([x,y,z-.121], [x,y,z], radius,iron,tip.i,.872,light,8)
    beam([x,y,z-.153],[x,y,z-.047],radius*2.6,radius*2.5,alloy,tip.i,.76)
  }
  for (const b of guns) {
    const { i, p:[x,y,z] } = b
    const bore = b.sleeve ?? i
    const ends = tips.filter(t => t.parent === bore)
    const points = ends.length ? ends.map(t => t.p) : [[x,y,small ? z+.148 : .48]]
    const radius = (small ? .026 : .052) * (points.length > 1 ? .72 : 1)
    for (const end of points) {
      const [ex,ey,ez] = end
      const joint = [x+(ex-x)*.85, y, z]
      if (ez <= z+.003) continue
      const pad = [ex,ey,z+(ez-z)*.58]
      cylinder(joint,end,radius,iron,bore,.693,light,8)
      if (kind==='builder') {
        for (const s of sides)
          beam([x+s*.062,y,z],[ex+s*.077,ey,ez+.032],.059,.104,paint,i,.587,.157,light)
      }
      beam(joint,pad,radius*3.03,radius*2.61,alloy,i,.84,.21,iron)
      if (detail) {
        cylinder([ex,ey,ez-(ez-z)*.167],[ex,ey,ez-.001],radius*1.09,paint,bore,1.07,iron,8)
        cylinder([ex,ey,ez-.002],[ex,ey,ez+.002],radius*.65,light,bore,1,light,8)
      }
    }
  }
}

export function aircraft(g) {
  const { block, cylinder, beam, plate, id, bones, style, seed, detail, panels } = g
  const carrier = /a010[47]$|xea0306/.test(id)
  const heavy = /0103|0304|040[12]/.test(id)
  const width = carrier || heavy ? .384 : .238 + .022*(seed%3)
  const swept = [ .084, .214, -.039, .408 ][style]
  const cut = [.147,.37,.151,.253][style]
  const nose = bones.find(b => b.name === 'Head')?.i ?? 0
  const rear = bones.find(b => b.name === 'Tail')?.i ?? 0
  beam([0,0,-.41],[0,-.021,.203],width,.434,iron,0,.89,cut)
  beam([0,.031,-.275],[0,.01,.235],width*1.12,.386,paint,0,.823,cut)
  beam([0,.012,.132],[0,-.016,.5],width*.934,.356,paint,nose,carrier ? .67 : heavy ? .441 : .159,.24,alloy)
  beam([0,.195,-.015],[0,.178,.303],width*.64,.183,alloy,nose,.37,.22)
  beam([0,.254,.051],[0,.218,.266],width*.499,.165,iron,nose,.36,.334,light)
  block([0,.318,.128],[width*.313,.048,.118],light,nose,.75,.26,[0,-.021])
  for (const s of sides) {
    const x = s*.309
    const wing = panels[s<0 ? 0 : 1] ?? panels[0] ?? 0
    const tipZ = (carrier ? .055 : -.321+swept) + (seed%5)*.009
    const wingShape = [[.052,.25],[.485,tipZ+.039],[.465,tipZ-.14],[.097,-.355]]
    plate(wingShape.map(([x,z]) => [s*x,z]),.02,.129,paint,wing,.954)
    plate([[.111,.205],[.441,tipZ+.023],[.401,tipZ-.032],[.178,.015]].map(([x,z]) => [s*x,z]),.083,.053,alloy,wing,.91)
    beam([s*.469,.014,tipZ-.127],[s*.469,.022,tipZ+.075],.056,.097,iron,wing,.56,.25,light)
    const engines = bones.filter(b => b.role === 'engine' && (b.p[0]===0 || Math.sign(b.p[0]) === s))
    const vectored = engines.some(b=>b.p[0]===0)
    const pods = g.linked && id === 'uea0104' && hasExtendedWalk(g.edition)
    const stations = pods ? [] : carrier || vectored ? [-.261,.217] : [-.25]
    for (const z of stations) {
      const owner = engines.find(b => Math.sign(b.p[2])===Math.sign(z))?.i ?? rear
      const w = carrier ? .192 : .117
      const offset = carrier ? .136 : .145
      const axis = carrier ? x : s*.181
      beam([axis,.008,z-offset],[axis,.027,z+offset],w,.245,paint,owner,.88,.225,iron)
      cylinder([axis,.024,z-.065],[axis,.024,z-offset-.061],w*.455,iron,owner,.84,light,10)
      if (detail) {
        block([axis,.145,z],[w*.68,.047,.121],alloy,owner,.77,.16)
        cylinder([axis,.024,z+offset-.024],[axis,.024,z+offset+.012],w*.319,alloy,owner,.79,iron,8)
      }
    }
    if (style===1 && !carrier) {
      const x=s*.364
      cylinder([x,-.064,tipZ],[x,.108,tipZ],.117,paint,wing,.903,alloy,12)
      cylinder([x,.107,tipZ],[x,.131,tipZ],.086,iron,wing,.79,light,12)
      beam([s*.12,.094,-.265],[s*.251,.313,-.463],.143,.198,paint,rear,.21,.173,alloy)
      beam([s*.105,.053,.177],[s*.242,.091,.291],.103,.084,alloy,nose,.42,.168,light)
    } else if (style===3 && !carrier) {
      beam([s*.226,.06,-.114],[s*.31,.128,.352],.161,.186,paint,wing,.106,.196,light)
      beam([s*.127,.074,-.063],[s*.29,.347,-.422],.107,.156,alloy,rear,.154,.131,paint)
      beam([s*.23,.04,-.185],[s*.343,.053,-.377],.181,.127,paint,rear,.225)
    } else {
      beam([s*.098,.111,-.277],[s*(.137+style*.015),.464,-.438],.083,.174,paint,rear,.469,.19,alloy)
      if (style===2)
        beam([s*.089,.068,.192],[s*.228,.158,.359],.124,.082,paint,nose,.467,.168,iron)
    }
    if (heavy) {
      beam([s*.304,-.061,-.193],[s*.29,-.083,.174],.109,.134,iron,0,.892,.176,alloy)
      cylinder([s*.301,-.106,-.149],[s*.29,-.101,.203],.043,paint,0,.448,light,8)
    }
    if (detail) {
      for (let j=0;j<3;++j)
        block([s*.073,.218,-.089-.051*j],[.072,.031,.023],iron,0,.82,0)
      block([s*.417,.095,tipZ-.033],[.047,.024,.115],light,wing,.772)
    }
  }
  if (carrier) {
    block([0,-.165,-.012],[.573,.146,.71],iron,0,.911,.19)
    for (const b of g.clamps ?? g.hooks) {
      const [x,y,z] = b.p
      block([x,y+.05,z],[.082,.129,.095],alloy,b.i,.9,.171)
    }
    for (const b of bones.filter(t => t.role==='door')) {
      block(b.p,[.16,.198,.233],paint,b.i,.734,.12,[0,0],alloy)
    }
  }
}

function submarine(g) {
  const { block, beam, cylinder, detail, id, style } = g
  beam([0,-.018,-.412],[0,-.018,.342],.726,.524,iron,0,.917,.321)
  beam([0,.073,-.334],[0,.041,.365],.716,.41,paint,0,.865,.353)
  beam([0,-.016,.287],[0,-.024,.498],.644,.471,paint,0,.313,.327,alloy)
  block([0,.286,-.074],[.324,.262,.206],iron,0,.68,.234,[0,-.033],paint)
  block([0,.396,-.096],[.216,.083,.121],alloy,0,.919,.246,[0,0],light)
  cylinder([0,.374,-.127],[0,.517,-.127],.029,iron,0,.746,light,7)
  for(const s of sides) {
    beam([s*.091,.037,-.281],[s*.416,.118,-.443],.138,.09,alloy,0,.489,.139)
    cylinder([s*.14,-.042,-.348],[s*.154,-.042,-.493],.117,iron,0,.611,light,10)
    beam([s*.261,.019,.132],[s*.497,.082,.092],.203,.084,paint,0,.547,.158,alloy)
    if(detail) for(let j=0;j<3;++j)
      block([s*.156,.231,.04+j*.071],[.104,.072,.051],alloy,0,.864,.162,[0,0],iron)
    if(style===3) beam([s*.225,.056,-.183],[s*.294,.267,-.314],.157,.113,alloy,0,.421,.184)
  }
  if (id==='xsb3202') cylinder([0,.313,0],[0,.451,0],.237,alloy,0,.59,light,10)
}

export function ship(g) {
  if (g.motion===5) return submarine(g)
  const { block, beam, plate, cylinder, detail, style, seed, first, id } = g
  const nose = [.076,.034,.136,.064][style]
  const aft = .305 + .024*(seed%4)
  const keel = [[-aft,-.475],[aft,-.475],[.457,.046],[.369,.283],[nose,.499],
    [-nose,.499],[-.369,.283],[-.457,.046]]
  plate(keel,-.11,.401,iron,0,.967,paint)
  plate(keel.map(([x,z])=>[x*.984,z*.98]),.122,.117,paint,0,.891,alloy)
  plate(keel.map(([x,z])=>[x*.797,z*.948]),.184,.038,iron,0,.915)
  if (id === 'uas0302') {
    for (const s of sides)
      block([s*.162,.274,-.04],[.196,.202,.405],paint,0,.742,.19,[-s*.041796,-.04])
  } else block([0,.274,-.04],[.52,.202,.405],paint,0,.742,.19,[0,-.04])
  block([0,.389,-.067],[.316,.151,.207],alloy,0,.711,.27)
  block([0,.465,-.053],[.299,.073,.126],iron,0,.832,.155,[0,0],light)
  const radar = first('rotor') || (id === 'uas0302' ? 0 : first('panel'))
  cylinder([0,.461,-.128],[0,.622,-.145],.054,iron,radar,.617,alloy,8)
  block([0,.625,-.145],[.284,.049,.058],alloy,radar,.745,.227,[0,0],paint)
  for (const {hip,knee,foot,side} of g.struts) {
    if (g.linked && hasWaterline(g.edition)) {
      const at = i => g.bones[i].rest.map((v,k) => v/g.dims[k])
      const a = at(hip), b = at(knee), c = at(foot)
      const s = Math.sign(a[0])
      beam(a,b,.091,.102,alloy,hip,.86,.18,iron)
      beam(b,b.map((v,i) => .12*v+.88*c[i]),.069,.089,paint,knee,.76,.17,iron)
      const [x,y,z] = b
      cylinder([x,y,z-.022],[x,y,z+.022],.068,iron,knee,.92,light,10)
      const toe = [c[0]+s*.083,c[1]+.026,c[2]]
      const heel = [c[0],c[1]+.054,c[2]]
      cylinder(heel,toe,.022,iron,foot,.9,alloy,8)
      cylinder(heel,[c[0],c[1]+.147,c[2]],.032,alloy,foot,.81,iron,8)
      block(toe,[.121,.052,.073],alloy,foot,.72,.2,[s*.011,0],iron)
      continue
    }
    const a = g.bones[hip].p, b = g.bones[knee].p, c = g.bones[foot].p
    beam(a,b,.094,.124,alloy,hip,.874,.19,iron)
    beam(b,c,.079,.101,paint,knee,.751,.153)
    cylinder(b,[b[0],b[1]+.106,b[2]],.034,iron,knee,.733,alloy,8)
    cylinder(c,[c[0],c[1]+.158,c[2]],.027,alloy,foot,.884,iron,8)
    cylinder([b[0],b[1],b[2]-.052],[b[0],b[1],b[2]+.052],.057,iron,knee,.971,light,8)
    block([c[0],c[1]+.037,c[2]],[.123,.074,.121],iron,foot,.761,.21,[side*.01,0],alloy)
  }
  for (const s of sides) {
    beam([s*aft,.026,-.42],[s*.37,.04,.249],.155,.179,paint,0,.765,.27,alloy)
    cylinder([s*aft,.029,-.399],[s*aft,.025,-.497],.077,iron,0,.702,light,8)
    if (style===3 || style===1)
      beam([s*.354,.103,-.253],[s*.441,.133,.337],.164,.138,alloy,0,.143,.213,paint)
    if (style===2)
      beam([s*.147,.18,-.193],[s*.313,.579,-.27],.081,.117,paint,0,.398,.218,light)
    if (detail) {
      for (let i=0;i<5;i++)
        block([s*.304,.191,-.28+i*.088],[.082,.046,.061],paint,0,.831,.141)
      cylinder([s*.144,.357,-.205],[s*.151,.537,-.248],.063,paint,0,.641,iron,8)
      block([s*.157,.23,.26],[.059,.04,.174],light,0,.749,.273)
    }
  }
  if (/030[34]/.test(id)) {
    block([0,.392,.056],[.716,.129,.807],paint,0,.917,.173,[0,0],alloy)
    block([0,.461,.067],[.521,.051,.712],iron,0,.894,.118)
    for(const s of sides)
      block([s*.209,.497,.073],[.027,.038,.581],light,0,.937,.112)
  }
}
