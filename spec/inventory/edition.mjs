export const base = ['T01', 'T02', 'T03', 'D01', 'T06', 'T06-actions', 'T04', 'D03']
export const desktop = [
  ['D04', 4, 304, 434],
  ['D05', 1, 14, 3],
  ['D06', 4, 80, 8],
  ['D07', 4, 56, 36],
  ['D08', 2, 19, 0],
  ['D09', 2, 10, 0],
  ['D10', 8, 6, 1],
]
export const measurements = [
  ['model-limits.tsv', 'base', 523],
  ['model-presence.tsv', 'base', 899],
  ['animation-timing.tsv', 'base', 109],
  ['animation-presence.tsv', 'base', 144],
  ['fixtures/D07/models-extra.tsv', 'D07', 3],
  ['fixtures/D07/move-extra.tsv', 'D04', 1],
  ['fixtures/T23/models-extra.tsv', 'T23', 3],
  ['fixtures/T23/animation-timing.tsv', 'T23', 13],
  ['fixtures/T40/models-extra.tsv', 'T40', 5],
  ['fixtures/T47/models-extra.tsv', 'T47', 2],
]
export const trials = { T01: 129, T02: 905, T03: 709, T04: 286, T06: 3623, T14: 26,
  T15: 584, T16: 1365, T23: 9, T26: 1, T32: 1 }
export const atlas = [
  ['A02', '', 1],
  ['A06', 'a06-', 1],
  ['A09', 'a09-', 1],
  ['A10', 'a10-', 1],
  ['A11', 'a11-', 4],
  ['A14', 'a14-', 6],
]
export const followups = [
  ['A02', '', 1],
  ['A06', 'a06-', 1],
  ['A09', 'a09-', 1],
  ['A10', 'a10-', 2],
]
export const continuation = [
  ['A11', 'a11-', 1],
  ['B11', 'b11-', 2],
  ['C11', 'c11-', 2],
]
export const sleeves = [
  ['A09', 'a09-', 1],
  ['B09', 'b09-', 1],
]
export const expected = {
  files: 5238, retained: 656,
  dds: { load: 1680, stat: 1855 },
  scm: { load: 549, stat: 887 },
  sca: { load: 123, stat: 143 },
  bp: { load: 1, stat: 0 },
  generatedQueries: 5502, retainedQueries: 2241, corroboratingQueries: 351,
  generatedModelsQueried: 428, retainedModelsQueried: 118,
  names: 1501, misses: 155, childSlots: 655, childModels: 40, childTargets: 61,
}
export const sha256 = '52e35fa015990be068870171e4da94f1d7d67d07afcc87a22b121891759f4f62'

export function hasSeraphimRelease(name) {
  return name === 'sim-132'
}

export function hasReleaseBuild(name) {
  return name === 'sim-131' || hasSeraphimRelease(name)
}

export function hasSupportFold(name) {
  return name === 'sim-130' || hasReleaseBuild(name)
}

export function hasReleaseTargets(name) {
  return name === 'sim-129' || hasSupportFold(name)
}

export function hasPassengerTargets(name) {
  return name === 'sim-128' || hasReleaseTargets(name)
}

export function hasLauncherControls(name) {
  return name === 'sim-127' || hasPassengerTargets(name)
}

export function hasRearTorpedoControl(name) {
  return name === 'sim-126' || hasLauncherControls(name)
}

export function hasStormControls(name) {
  return name === 'sim-125' || hasRearTorpedoControl(name)
}

export function hasDeploymentControls(name) {
  return name === 'sim-124' || hasStormControls(name)
}

export function hasTorpedoParents(name) {
  return name === 'sim-123' || hasDeploymentControls(name)
}

export function hasOpenerPoints(name) {
  return name === 'sim-122' || hasTorpedoParents(name)
}

export function hasDamagePoints(name) {
  return name === 'sim-121' || hasOpenerPoints(name)
}

export function hasBoardingEffects(name) {
  return name === 'sim-120' || hasDamagePoints(name)
}

export function hasCarrierTakeoff(name) {
  return name === 'sim-119' || hasBoardingEffects(name)
}

export function hasActivationTargets(name) {
  return name === 'sim-118' || hasCarrierTakeoff(name)
}

export function hasCarrierTimers(name) {
  return name === 'sim-117' || hasActivationTargets(name)
}

export function hasDamageEmitters(name) {
  return name === 'sim-116' || hasCarrierTimers(name)
}

export function hasPowerControls(name) {
  return name === 'sim-115' || hasDamageEmitters(name)
}

export function hasStaticRiderControls(name) {
  return name === 'sim-114' || hasPowerControls(name)
}

export function hasExtraRiderControls(name) {
  return name === 'sim-113' || hasStaticRiderControls(name)
}

export function hasWalkerLossControls(name) {
  return name === 'sim-112' || hasExtraRiderControls(name)
}

export function hasAlternateRiderControls(name) {
  return name === 'sim-111' || hasWalkerLossControls(name)
}

export function hasCargoLossControls(name) {
  return name === 'sim-110' || hasAlternateRiderControls(name)
}

export function hasNaturalTargets(name) {
  return name === 'sim-109' || hasCargoLossControls(name)
}

export function hasWaterEffects(name) {
  return name === 'sim-108' || hasNaturalTargets(name)
}

export function hasSinkingControls(name) {
  return name === 'sim-107' || hasWaterEffects(name)
}

export function hasResourceControls(name) {
  return name === 'sim-106' || hasSinkingControls(name)
}

export function hasUpgradeControls(name) {
  return name === 'sim-105' || hasResourceControls(name)
}

export function hasYardControls(name) {
  return name === 'sim-104' || hasUpgradeControls(name)
}

export function hasLandRoots(name) {
  return name === 'sim-103' || hasYardControls(name)
}

export function hasDeathAndTargetControls(name) {
  return name === 'sim-102' || hasLandRoots(name)
}

export function hasEmitterControls(name) {
  return name === 'sim-101' || hasDeathAndTargetControls(name)
}

export function hasSharedTakeoffFix(name) {
  return name === 'sim-100' || hasEmitterControls(name)
}

export function hasFlightControls(name) {
  return name === 'sim-99' || hasSharedTakeoffFix(name)
}

export function hasConsumerControls(name) {
  return name === 'sim-98' || hasFlightControls(name)
}

export function hasTransferControls(name) {
  return name === 'sim-97' || hasConsumerControls(name)
}

export function hasWaterImpactControls(name) {
  return name === 'sim-96' || hasTransferControls(name)
}

export function hasEventControls(name) {
  return name === 'sim-95' || hasWaterImpactControls(name)
}

export function hasProductionControls(name) {
  return name === 'sim-94' || hasEventControls(name)
}

export function hasNavalControls(name) {
  return name === 'sim-93' || hasProductionControls(name)
}

export function hasCrossingControls(name) {
  return name === 'sim-92' || hasNavalControls(name)
}

export function hasHeldControls(name) {
  return name === 'sim-91' || hasCrossingControls(name)
}

export function hasMovementControls(name) {
  return name === 'sim-90' || hasHeldControls(name)
}

export function hasWaterlineControls(name) {
  return name === 'sim-89' || hasMovementControls(name)
}

export function hasBoardingActions(name) {
  return name === 'sim-88' || hasWaterlineControls(name)
}

export function hasContactActions(name) {
  return name === 'sim-87' || hasBoardingActions(name)
}

export function hasImpactFrames(name) {
  return name === 'sim-86' || hasContactActions(name)
}

export function hasFixedFire(name) {
  return name === 'sim-85' || hasImpactFrames(name)
}

export function hasSorties(name) {
  return name === 'sim-84' || hasFixedFire(name)
}

export function hasBeamOrigins(name) {
  return name === 'sim-83' || hasSorties(name)
}

export function hasAirSeaFire(name) {
  return name === 'sim-82' || hasBeamOrigins(name)
}

export function hasFiringPaths(name) {
  return name === 'sim-81' || hasAirSeaFire(name)
}

export function hasStructureUpgrades(name) {
  return name === 'sim-80' || hasFiringPaths(name)
}

export function hasForestGroups(name) {
  return name === 'sim-79' || hasStructureUpgrades(name)
}

export function hasChildSockets(name) {
  return name === 'sim-78' || hasForestGroups(name)
}

export function hasStrategicLaunches(name) {
  return name === 'sim-77' || hasChildSockets(name)
}

export function hasExtendedWalk(name) {
  return name === 'sim-76' || hasStrategicLaunches(name)
}

export function hasTargetMotion(name) {
  return name === 'sim-75' || hasExtendedWalk(name)
}

export function hasMobileAim(name) {
  return name === 'sim-74' || hasTargetMotion(name)
}

export function hasVehicleMounts(name) {
  return name === 'sim-73' || hasMobileAim(name)
}

export function hasMeasuredWalk(name) {
  return name === 'sim-72' || hasVehicleMounts(name)
}

export function hasWaterline(name) {
  return name === 'sim-71' || hasMeasuredWalk(name)
}

export function hasBatteries(name) {
  return name === 'sim-70' || hasWaterline(name)
}

export function hasGroundGuns(name) {
  return name === 'sim-69' || hasBatteries(name)
}

export function hasForwardFall(name) {
  return name === 'sim-68' || hasGroundGuns(name)
}

export function hasCarrierLift(name) {
  return name === 'sim-67' || hasForwardFall(name)
}

export function hasBoundedLift(name) {
  return name === 'sim-66' || hasCarrierLift(name)
}

export function hasArmBalance(name) {
  return name === 'sim-65' || hasBoundedLift(name)
}

export function hasDiagonalSupport(name) {
  return name === 'sim-64' || hasArmBalance(name)
}

export function hasCommanderTurn(name) {
  return name === 'sim-63' || hasDiagonalSupport(name)
}

export function hasSupportTransfer(name) {
  return name === 'sim-62' || hasCommanderTurn(name)
}

export function hasPairedWalk(name) {
  return name === 'sim-61' || hasSupportTransfer(name)
}

export function hasSupportBalance(name) {
  return name === 'sim-60' || hasPairedWalk(name)
}

export function hasEngineerArm(name) {
  return name === 'sim-59' || hasSupportBalance(name)
}

export function hasAirTransports(name) {
  return name === 'sim-58' || hasEngineerArm(name)
}

export function hasTransportHooks(name) {
  return name === 'sim-57' || hasAirTransports(name)
}

export function hasMovingPassengers(name) {
  return name === 'sim-56' || hasTransportHooks(name)
}

export function hasPassengerFolds(name) {
  return name === 'sim-55' || hasMovingPassengers(name)
}

export function hasLightWalkers(name) {
  return name === 'sim-54' || hasPassengerFolds(name)
}

export function hasExperimentalWalkers(name) {
  return name === 'sim-53' || hasLightWalkers(name)
}

export function hasCommanderMovement(name) {
  return name === 'sim-52' || hasExperimentalWalkers(name)
}

export function hasCybranLegs(name) {
  return name === 'sim-51' || hasCommanderMovement(name)
}

export function hasLineMounts(name) {
  return name === 'sim-50' || hasCybranLegs(name)
}

export function hasHeavyMounts(name) {
  return name === 'sim-49' || hasLineMounts(name)
}

export function hasSupportArms(name) {
  return name === 'sim-48' || hasHeavyMounts(name)
}

export function hasWalkingWeapons(name) {
  return name === 'sim-47' || hasSupportArms(name)
}

export function hasWalkingSupports(name) {
  return name === 'sim-46' || hasWalkingWeapons(name)
}

export function hasActiveMounts(name) {
  return name === 'sim-45' || hasWalkingSupports(name)
}

export function hasNavalTargets(name) {
  return name === 'sim-43' || name === 'sim-44' || hasActiveMounts(name)
}

export function meshTables(name) {
  const files = [
    'model-limits','model-presence','fixtures/D07/models-extra','fixtures/D07/move-extra',
    'fixtures/T23/models-extra','fixtures/T40/models-extra','fixtures/T47/models-extra',
  ]
  if (hasBatteries(name)) files.push('fixtures/T188/models-extra')
  if (hasFlightControls(name)) files.push('fixtures/T445/models-extra')
  if (hasLandRoots(name)) files.push('fixtures/T470/models-extra')
  return files
}

export function clipTables(name) {
  const files = ['animation-timing','animation-presence','fixtures/T23/animation-timing']
  if (hasNavalTargets(name)) files.push('fixtures/T136/animation-timing')
  if (hasActiveMounts(name)) files.push('fixtures/T137/animation-timing')
  if (hasLineMounts(name)) files.push('fixtures/T162/animation-timing')
  if (hasLightWalkers(name)) files.push('fixtures/T166/animation-timing')
  if (hasPassengerFolds(name)) files.push('fixtures/T167/animation-timing','fixtures/T168/animation-timing')
  if (hasMovingPassengers(name)) files.push('fixtures/T169/animation-timing','fixtures/T170/animation-timing')
  if (hasBatteries(name)) files.push('fixtures/T188/animation-timing')
  if (hasStrategicLaunches(name)) files.push('fixtures/T217/animation-timing','fixtures/T218/animation-timing')
  if (hasStructureUpgrades(name)) files.push('fixtures/T221/animation-timing')
  if (hasFiringPaths(name)) files.push('fixtures/T224/animation-timing')
  if (hasFixedFire(name)) files.push('fixtures/T245/animation-timing')
  if (hasContactActions(name)) files.push('fixtures/T259/animation-timing','fixtures/T260/animation-timing')
  if (hasCrossingControls(name)) files.push('fixtures/T355/animation-timing')
  if (hasNavalControls(name)) files.push('fixtures/T375/animation-timing')
  if (hasProductionControls(name)) files.push('fixtures/T388/animation-timing')
  if (hasLandRoots(name)) files.push('fixtures/T474/animation-timing')
  if (hasEventControls(name)) files.push('fixtures/T403/animation-timing')
  if (hasSorties(name)) files.push('fixtures/T237/animation-timing')
  if (hasBeamOrigins(name)) files.push('fixtures/T232/animation-timing','fixtures/T233/animation-timing')
  return files
}

export function hasCreationBindings(name) {
  return ['sim-34', 'sim-35', 'sim-36', 'sim-37', 'sim-38', 'sim-39', 'sim-40', 'sim-41', 'sim-42', 'sim-43', 'sim-44', 'sim-45', 'sim-46', 'sim-47', 'sim-48', 'sim-49', 'sim-50', 'sim-51', 'sim-52', 'sim-53', 'sim-54', 'sim-55', 'sim-56', 'sim-57', 'sim-58', 'sim-59', 'sim-60', 'sim-61', 'sim-62', 'sim-63', 'sim-64', 'sim-65', 'sim-66', 'sim-67', 'sim-68', 'sim-69', 'sim-70', 'sim-71', 'sim-72', 'sim-73', 'sim-74', 'sim-75', 'sim-76', 'sim-77', 'sim-78', 'sim-79', 'sim-80', 'sim-81', 'sim-82', 'sim-83', 'sim-84', 'sim-85', 'sim-86', 'sim-87', 'sim-88', 'sim-89', 'sim-90', 'sim-91', 'sim-92', 'sim-93', 'sim-94', 'sim-95', 'sim-96', 'sim-97', 'sim-98', 'sim-99', 'sim-100', 'sim-101', 'sim-102', 'sim-103', 'sim-104', 'sim-105', 'sim-106', 'sim-107', 'sim-108', 'sim-109', 'sim-110', 'sim-111', 'sim-112', 'sim-113', 'sim-114', 'sim-115', 'sim-116', 'sim-117', 'sim-118', 'sim-119', 'sim-120', 'sim-121', 'sim-122', 'sim-123', 'sim-124', 'sim-125', 'sim-126', 'sim-127', 'sim-128', 'sim-129', 'sim-130', 'sim-131', 'sim-132'].includes(name)
}

export function profile(name = 'sim-32') {
  if (name === 'sim-32') return { name, desktop, expected, sha256 }
  if (name === 'sim-33') return {
    name,
    desktop: [...desktop, ['D11', 5, 19, 2]],
    expected: { ...expected, files: 5257, dds: { load: 1701, stat: 1853 } },
    sha256: 'd826d542a7cb5e27ef61b9fd8f87664dd33e60eb63ca5d8979366eeef96d9534',
  }
  if (hasLandRoots(name)) {
    const parent = profile('sim-102')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5332, scm: { load: 576, stat: 864 }, sca: { load: 194, stat: 143 } },
      sha256: 'c23fd46c4f053d64af56a0e6dcc33fc261751035d0a62d52e6864135fd8897f8',
    }
  }
  if (hasFlightControls(name)) {
    const parent = profile('sim-98')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5328, scm: { load: 574, stat: 864 } },
      sha256: '4759c1cfcdc60a5e1f419c00488a46f4b7a67f7178b81830960ebc437ec52c54',
    }
  }
  if (hasEventControls(name)) {
    const parent = profile('sim-94')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5327, sca: { load: 192, stat: 143 } },
      sha256: '460e39b309a21b840fddc0bcc184f0c16a8b06cba220d8a654f8e14b59afecb3',
    }
  }
  if (hasProductionControls(name)) {
    const parent = profile('sim-93')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5326, sca: { load: 191, stat: 143 } },
      sha256: 'a91a99b2e2f291a4383161840a5222af05acff236e8d88b0d173ab2f0ab2b8a6',
    }
  }
  if (hasNavalControls(name)) {
    const parent = profile('sim-92')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5324, sca: { load: 189, stat: 143 } },
      sha256: '7bf0a6e1c44a91b37e2ba387ddf1f9c691f3d5b1df84d1cf119d2cf84b0658ca',
    }
  }
  if (hasCrossingControls(name)) {
    const parent = profile('sim-91')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5318, sca: { load: 183, stat: 143 } },
      sha256: 'a124d2fc1f4b4affb76087bc35ef7a7c07fb8581b391293f6ddc4a20de8ba1f3',
    }
  }
  if (hasContactActions(name)) {
    const parent = profile('sim-86')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5317, sca: { load: 182, stat: 143 } },
      sha256: '6e033bfac0ad9e2b58b058dcb6b59ed1b522272932bbc5b4e7314e904e45333e',
    }
  }
  if (hasFixedFire(name)) {
    const parent = profile('sim-84')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5309, scm: { load: 573, stat: 864 }, sca: { load: 174, stat: 143 } },
      sha256: 'ed00dab3fe9d73398e900a124e1843d773c8f02573aa0ecef150ff0880cf37da',
    }
  }
  if (hasSorties(name)) {
    const parent = profile('sim-83')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5308, scm: { load: 568, stat: 869 }, sca: { load: 173, stat: 143 } },
      sha256: 'e85c65423258a92b81579b28a00b339c6fa054ac7bced168a6624372472121e7',
    }
  }
  if (hasBeamOrigins(name)) {
    const parent = profile('sim-82')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5305, scm: { load: 564, stat: 873 }, sca: { load: 170, stat: 143 } },
      sha256: '63f6d602f20cd97dcbbac1b7d19d5e20b426df71b88a0d6f8310b2c034957b5a',
    }
  }
  if (hasAirSeaFire(name)) {
    const parent = profile('sim-81')
    return {
      ...parent, name,
      expected: { ...parent.expected, scm: { load: 563, stat: 874 } },
      sha256: '771769949b22aeaf21ad53d3b8738a66b9fbefdcbd9fab895ad0d76814ef6c76',
    }
  }
  if (hasFiringPaths(name)) {
    const parent = profile('sim-80')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5303, scm: { load: 558, stat: 879 }, sca: { load: 168, stat: 143 } },
      sha256: '79751db2d77d9a22c68be928d49b865312c884b0d6e965b67fa461a0cd62bf92',
    }
  }
  if (hasStructureUpgrades(name)) {
    const parent = profile('sim-79')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5301, sca: { load: 166, stat: 143 } },
      sha256: 'a4857084f8396a97901ec6920897bf2fc93b7eed4972d2dfcf4bf0421d43ccdc',
    }
  }
  if (hasStrategicLaunches(name)) {
    const parent = profile('sim-76')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5296, scm: { load: 554, stat: 883 }, sca: { load: 161, stat: 143 } },
      sha256: '217a9aa4f7e98792b83de47175140d15ab5924ecd72dafbe84c1f89d6f19be6a',
    }
  }
  if (hasBatteries(name)) {
    const parent = profile('sim-69')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5289, scm: { load: 550, stat: 887 }, sca: { load: 154, stat: 143 } },
      sha256: 'c394ad23add3ec6ff01fe97ce6a278144266a5c00599a45efb0c11f7e306bdfc',
    }
  }
  if (hasMovingPassengers(name)) {
    const parent = profile('sim-55')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5287, sca: { load: 153, stat: 143 } },
      sha256: '34ba08a6c4785cfdb023fca5b16eb9f0ed3612a8c050c5614943d9a7fa730729',
    }
  }
  if (hasPassengerFolds(name)) {
    const parent = profile('sim-54')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5270, sca: { load: 136, stat: 143 } },
      sha256: 'dfa0cbb44bdd1ca7f7175c65dc616264682d984c3b968e50e7d0f1cb81703011',
    }
  }
  if (hasLightWalkers(name)) {
    const parent = profile('sim-53')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5262, sca: { load: 128, stat: 143 } },
      sha256: '077667c41e14e4232193fc11ba8b58e40c126bcf457fcc5684f6623b672be559',
    }
  }
  if (hasLineMounts(name)) {
    const parent = profile('sim-49')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5261, sca: { load: 127, stat: 143 } },
      sha256: 'd54cb88f97f40abccb96a8c855c0ee8962094dc7052a0b34a0cf11dabd5f825c',
    }
  }
  if (hasActiveMounts(name)) {
    const parent = profile('sim-44')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5260, sca: { load: 126, stat: 143 } },
      sha256: '06e6126096bc25513317db7ba613f80414ad727b37f3278ae8e00992802d733a',
    }
  }
  if (hasNavalTargets(name)) {
    const parent = profile('sim-42')
    return {
      ...parent, name,
      expected: { ...parent.expected, files: 5258, sca: { load: 124, stat: 143 } },
      sha256: '2ec9546bce6f58f3cd8918981bbe469d96083d63df77dc8b08109dbf15d9d921',
    }
  }
  if (hasCreationBindings(name)) {
    const parent = profile('sim-33')
    return {
      ...parent, name,
      expected: { ...parent.expected, generatedQueries: 5509, names: 1508 },
      sha256: '2aad5b3ff654fad4fe65f3c674f1530d8c8737c9c3b51eba4bf7c1e96e782769',
    }
  }
  throw new Error('Expected sim-32, sim-33, sim-34, sim-35, sim-36, sim-37, sim-38, sim-39, sim-40, sim-41, sim-42, sim-43, sim-44, sim-45, sim-46, sim-47, sim-48, sim-49, sim-50, sim-51, sim-52, sim-53, sim-54, sim-55, sim-56, sim-57, sim-58, sim-59, sim-60, sim-61, sim-62, sim-63, sim-64, sim-65, sim-66, sim-67, sim-68, sim-69, sim-70, sim-71, sim-72, sim-73, sim-74, sim-75, sim-76, sim-77, sim-78, sim-79, sim-80, sim-81, sim-82, sim-83, sim-84, sim-85, sim-86, sim-87, sim-88, sim-89, sim-90, sim-91, sim-92, sim-93, sim-94, sim-95, sim-96, sim-97, sim-98, sim-99, sim-100, sim-101, sim-102, sim-103, sim-104, sim-105, sim-106, sim-107, sim-108, sim-109, sim-110, sim-111, sim-112, sim-113, sim-114, sim-115, sim-116, sim-117, sim-118, sim-119, sim-120, sim-121, sim-122, sim-123, sim-124, sim-125, sim-126, sim-127, sim-128, sim-129, sim-130, sim-131 or sim-132')
}

export function selection(input) {
  const args = input.slice()
  let name = 'sim-32'
  if (args[0] === '--edition') {
    args.shift()
    if (!args.length) throw new Error('Missing edition')
    name = args.shift()
  }
  if (args.includes('--edition')) throw new Error('Expected a single leading edition')
  return { edition: profile(name).name, args }
}
