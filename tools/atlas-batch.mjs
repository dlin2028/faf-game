import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {atlas} from '../generators/map/atlas.mjs'
import batches from '../spec/reference/fixtures/T52/batches.json' with {type:'json'}
import baseline from '../spec/forms/sim-26/edition.json' with {type:'json'}
import attachments from '../spec/forms/sim-30/edition.json' with {type:'json'}
import controls from '../spec/forms/sim-31/edition.json' with {type:'json'}
import effects from '../spec/forms/sim-32/edition.json' with {type:'json'}
import desktop from '../spec/paint/d11/edition.json' with {type:'json'}
import creation from '../spec/forms/sim-34/edition.json' with {type:'json'}
import paired from '../spec/forms/sim-35/edition.json' with {type:'json'}
import crossbar from '../spec/forms/sim-36/edition.json' with {type:'json'}
import steady from '../spec/forms/sim-37/edition.json' with {type:'json'}
import linked from '../spec/forms/sim-38/edition.json' with {type:'json'}
import firing from '../spec/forms/sim-39/edition.json' with {type:'json'}
import shoals from '../spec/forms/sim-40/edition.json' with {type:'json'}
import flight from '../spec/forms/sim-41/edition.json' with {type:'json'}
import commander from '../spec/forms/sim-42/edition.json' with {type:'json'}
import tide from '../spec/forms/sim-43/edition.json' with {type:'json'}
import screen from '../spec/forms/sim-44/edition.json' with {type:'json'}
import salvo from '../spec/forms/sim-45/edition.json' with {type:'json'}
import stride from '../spec/forms/sim-46/edition.json' with {type:'json'}
import infantry from '../spec/forms/sim-47/edition.json' with {type:'json'}
import support from '../spec/forms/sim-48/edition.json' with {type:'json'}
import cybran from '../spec/forms/sim-51/edition.json' with {type:'json'}
import movement from '../spec/forms/sim-52/edition.json' with {type:'json'}
import walkers from '../spec/forms/sim-53/edition.json' with {type:'json'}
import passengers from '../spec/forms/sim-54/edition.json' with {type:'json'}
import folds from '../spec/forms/sim-55/edition.json' with {type:'json'}
import moving from '../spec/forms/sim-56/edition.json' with {type:'json'}
import carriers from '../spec/forms/sim-57/edition.json' with {type:'json'}
import bays from '../spec/forms/sim-58/edition.json' with {type:'json'}
import engineers from '../spec/forms/sim-59/edition.json' with {type:'json'}
import balanced from '../spec/forms/sim-60/edition.json' with {type:'json'}
import diagonal from '../spec/forms/sim-61/edition.json' with {type:'json'}
import tandem from '../spec/forms/sim-62/edition.json' with {type:'json'}
import pivot from '../spec/forms/sim-63/edition.json' with {type:'json'}
import axle from '../spec/forms/sim-64/edition.json' with {type:'json'}
import elbows from '../spec/forms/sim-65/edition.json' with {type:'json'}
import seated from '../spec/forms/sim-66/edition.json' with {type:'json'}
import cargo from '../spec/forms/sim-67/edition.json' with {type:'json'}
import skid from '../spec/forms/sim-68/edition.json' with {type:'json'}
import flak from '../spec/forms/sim-69/edition.json' with {type:'json'}
import barrage from '../spec/forms/sim-70/edition.json' with {type:'json'}
import shore from '../spec/forms/sim-71/edition.json' with {type:'json'}
import poses from '../spec/forms/sim-72/edition.json' with {type:'json'}
import recon from '../spec/forms/sim-73/edition.json' with {type:'json'}
import arcs from '../spec/forms/sim-74/edition.json' with {type:'json'}
import sights from '../spec/forms/sim-75/edition.json' with {type:'json'}
import vessel from '../spec/forms/sim-76/edition.json' with {type:'json'}
import silos from '../spec/forms/sim-77/edition.json' with {type:'json'}
import grove from '../spec/forms/sim-78/edition.json' with {type:'json'}
import forest from '../spec/forms/sim-79/edition.json' with {type:'json'}
import upgrades from '../spec/forms/sim-80/edition.json' with {type:'json'}
import volley from '../spec/forms/sim-81/edition.json' with {type:'json'}
import airborne from '../spec/forms/sim-82/edition.json' with {type:'json'}
import origins from '../spec/forms/sim-83/edition.json' with {type:'json'}
import sorties from '../spec/forms/sim-84/edition.json' with {type:'json'}
import emplacements from '../spec/forms/sim-85/edition.json' with {type:'json'}
import impacts from '../spec/forms/sim-86/edition.json' with {type:'json'}
import contacts from '../spec/forms/sim-87/edition.json' with {type:'json'}
import rides from '../spec/forms/sim-88/edition.json' with {type:'json'}
import depth from '../spec/forms/sim-89/edition.json' with {type:'json'}
import detachments from '../spec/forms/sim-90/edition.json' with {type:'json'}
import heldActions from '../spec/forms/sim-91/edition.json' with {type:'json'}
import shorelines from '../spec/forms/sim-92/edition.json' with {type:'json'}
import fleetControls from '../spec/forms/sim-93/edition.json' with {type:'json'}
import productionControls from '../spec/forms/sim-94/edition.json' with {type:'json'}
import eventControls from '../spec/forms/sim-95/edition.json' with {type:'json'}
import waterImpactControls from '../spec/forms/sim-96/edition.json' with {type:'json'}
import transferControls from '../spec/forms/sim-97/edition.json' with {type:'json'}
import consumerControls from '../spec/forms/sim-98/edition.json' with {type:'json'}
import flightControls from '../spec/forms/sim-99/edition.json' with {type:'json'}
import sharedTakeoff from '../spec/forms/sim-100/edition.json' with {type:'json'}
import emitterControls from '../spec/forms/sim-101/edition.json' with {type:'json'}
import deathActionControls from '../spec/forms/sim-102/edition.json' with {type:'json'}
import landRootControls from '../spec/forms/sim-103/edition.json' with {type:'json'}
import yardControls from '../spec/forms/sim-104/edition.json' with {type:'json'}
import upgradeControls from '../spec/forms/sim-105/edition.json' with {type:'json'}
import resourceControls from '../spec/forms/sim-106/edition.json' with {type:'json'}
import sinkingControls from '../spec/forms/sim-107/edition.json' with {type:'json'}
import waterEffects from '../spec/forms/sim-108/edition.json' with {type:'json'}
import naturalTargets from '../spec/forms/sim-109/edition.json' with {type:'json'}
import cargoLossControls from '../spec/forms/sim-110/edition.json' with {type:'json'}
import alternateRiderControls from '../spec/forms/sim-111/edition.json' with {type:'json'}
import walkerLossControls from '../spec/forms/sim-112/edition.json' with {type:'json'}
import extraRiderControls from '../spec/forms/sim-113/edition.json' with {type:'json'}
import staticRiderControls from '../spec/forms/sim-114/edition.json' with {type:'json'}
import powerControls from '../spec/forms/sim-115/edition.json' with {type:'json'}
import damageEmitters from '../spec/forms/sim-116/edition.json' with {type:'json'}
import carrierTimers from '../spec/forms/sim-117/edition.json' with {type:'json'}
import activationTargets from '../spec/forms/sim-118/edition.json' with {type:'json'}
import carrierTakeoff from '../spec/forms/sim-119/edition.json' with {type:'json'}
import boardingEffects from '../spec/forms/sim-120/edition.json' with {type:'json'}
import damagePoints from '../spec/forms/sim-121/edition.json' with {type:'json'}
import openerPoints from '../spec/forms/sim-122/edition.json' with {type:'json'}
import launchParents from '../spec/forms/sim-123/edition.json' with {type:'json'}
import deploymentControls from '../spec/forms/sim-124/edition.json' with {type:'json'}
import stormControls from '../spec/forms/sim-125/edition.json' with {type:'json'}
import rearControls from '../spec/forms/sim-126/edition.json' with {type:'json'}
import launcherControls from '../spec/forms/sim-127/edition.json' with {type:'json'}
import passengerTargets from '../spec/forms/sim-128/edition.json' with {type:'json'}
import releaseTargets from '../spec/forms/sim-129/edition.json' with {type:'json'}
import supportFold from '../spec/forms/sim-130/edition.json' with {type:'json'}
import releaseBuild from '../spec/forms/sim-131/edition.json' with {type:'json'}
import seraphimRelease from '../spec/forms/sim-132/edition.json' with {type:'json'}
import line from '../spec/forms/sim-50/edition.json' with {type:'json'}
import heavy from '../spec/forms/sim-49/edition.json' with {type:'json'}
import {checkPlayback} from './evidence.mjs'
import {checkedFile,fileMatches,hashFile,requireFact} from './files.mjs'
import {verifyReplayOutcomes} from './replay/outcomes.mjs'

const releases=new Map([attachments,controls,effects,desktop,creation,paired,crossbar,steady,linked,firing,shoals,flight,commander,tide,screen,salvo,stride,infantry,support,heavy,line,cybran,movement,walkers,passengers,folds,moving,carriers,bays,engineers,balanced,diagonal,tandem,pivot,axle,elbows,seated,cargo,skid,flak,barrage,shore,poses,recon,arcs,sights,vessel,silos,grove,forest,upgrades,volley,airborne,origins,sorties,emplacements,impacts,contacts,rides,depth,detachments,heldActions,shorelines,fleetControls,productionControls,eventControls,waterImpactControls,transferControls,consumerControls,flightControls,sharedTakeoff,emitterControls,deathActionControls,landRootControls,yardControls,upgradeControls,resourceControls,sinkingControls,waterEffects,naturalTargets,cargoLossControls,alternateRiderControls,walkerLossControls,extraRiderControls,staticRiderControls,powerControls,damageEmitters,carrierTimers,activationTargets,carrierTakeoff,boardingEffects,damagePoints,openerPoints,launchParents,deploymentControls,stormControls,rearControls,launcherControls,passengerTargets,releaseTargets,supportFold,releaseBuild,seraphimRelease].map(receipt=>[receipt.name,receipt.manifest_sha256]))

export function atlasManifest(label, edition='sim-26') {
  if (edition === 'sim-26') return baseline.manifest_sha256
  requireFact(releases.has(edition), 'Unknown Atlas edition')
  requireFact(label !== 'lead1' && label !== 'lead2', 'The lead trials require sim-26')
  return releases.get(edition)
}

export function batchPlan(label,groups=batches) {
  requireFact(typeof label==='string' && /^[1-8]$/.test(label),'Expected a batch number from 1 to 8')
  requireFact(groups.length===8 && groups.every(q=>Array.isArray(q) && q.length>0 && q.every(Number.isInteger)) &&
    groups[0].length===1 && groups[0][0]===29,'Invalid Atlas batches')
  const fields=groups.flat().sort((a,b)=>a-b)
  requireFact(atlas.length===54 && fields.length===54 &&
    fields.every((v,i)=>v===i+1 && atlas[i].case==='A'+String(v).padStart(2,'0')),'Invalid field coverage')
  const plan=groups[Number(label)-1].map(n=>({
    scenario:atlas[n-1].id,...(n===29?{limit:112000}:{})
  }))
  return {plan,timeoutSeconds:label==='1'?21600:7200}
}

export function atlasTrialPlan(label) {
  if (label !== 'lead1' && label !== 'lead2') return batchPlan(label)
  const fields = label === 'lead1' ? [48,35,39,47,38,17] : [32,2,4,43,54,18]
  const plan = fields.map(n => ({scenario: atlas[n-1].id}))
  return {plan, timeoutSeconds:7200, leadMs:25}
}

export function batchPasses(rows,outcomes) {
  return rows.length>0 && rows.length===outcomes.length && rows.every((r,i)=>
    r.label===String(i+1).padStart(3,'0') && r.label===outcomes[i].label &&
    r.passed===true && outcomes[i].passed===true)
}

const text=(dir,file)=>readFileSync(checkedFile(dir,file),'utf8')
const json=(dir,name)=>JSON.parse(text(dir,name+'.json'))

export async function outcomeReceipt(base,request,manifestSha256) {
  const diagnostic=json(base,'diagnostic')
  const replay=json(base,'capture')
  requireFact(diagnostic.manifestSha256===manifestSha256 && diagnostic.replaySha256===replay.sha256,
    'Mismatched diagnostic identity')
  const server=join(base,'server'),reader=join(base,'reader')
  const recording=checkedFile(server,'game.scfareplay')
  fileMatches(recording,replay)
  const live=json(server,'result')
  requireFact(live.map===request.map && live.players.length===request.players.length &&
    request.players.every(p=>live.players.some(a=>a.army===p.army && a.name===p.name && a.team===p.team && !a.human)),
    'Different player list on server')
  checkPlayback(text(reader,'stdout.txt'),live.lastBeat,request.players.length)
  const sync=checkedFile(reader,'sync.bin'),csv=checkedFile(reader,'lanes.csv')
  const dump=hashFile(sync),lanes=hashFile(csv)
  const observed=await verifyReplayOutcomes(sync,csv,live)
  requireFact(dump.bytes===observed.syncBytes+8*observed.frames,'Inconsistent dump length')
  fileMatches(sync,dump)
  fileMatches(csv,lanes)
  fileMatches(recording,replay)
  return {manifestSha256,matchSha256:request.matchSha256,replay,dump,lanes,...observed}
}
