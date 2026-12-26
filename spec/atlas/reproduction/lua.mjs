const quote=v=>"'"+String(v).replaceAll('\\','\\\\').replaceAll("'","\\'").replaceAll('\n','\\n')+"'"
export function scenario(f) {
  const {title,description,N,P,armies,row}=f
  return [
    'version = 3',
    'ScenarioInfo = {',
    '    name = '+quote(title)+',',
    '    description = '+quote(description)+',',
    "    preview = '',",
    '    map_version = 1,',
    "    type = 'skirmish',",
    '    starts = true,',
    '    size = { '+N+', '+N+' },',
    '    map = '+quote(P+'.scmap')+',',
    '    save = '+quote(P+'_save.lua')+',',
    '    script = '+quote(P+'_script.lua')+',',
    '    reclaim = { 0, 0 },',
    '    norushradius = '+row.rush+',',
    '    Configurations = {',
    '        standard = {',
    "            teams = { { name = 'FFA', armies = { "+armies.map(quote).join(', ')+' } } },',
    '            customprops = {},',
    '        },',
    '    },',
    '}',
    ''
  ].join('\n')
}
export function save(f) {
  const lines=['Scenario = {','    MasterChain = { _MASTERCHAIN_ = { Markers = {']
  for(const v of [...f.starts,...f.Mass,...f.Hydrocarbon,...f.hints]) {
    const {type,name,x,y,z,graph,adj}=v
    lines.push(
      '        ['+quote(name)+'] = {',
      '            type = STRING('+quote(type)+'),',
      '            position = VECTOR3('+[x,y,z].join(', ')+'),',
      '            orientation = VECTOR3(0, 0, 0),'
    )
    if(type==='Mass' || type==='Hydrocarbon')
      lines.push('            resource = BOOLEAN(true), size = FLOAT('+(type==='Mass'?1:3)+'), amount = FLOAT(100),')
    else if(type!=='Blank Marker')
      lines.push('            hint = BOOLEAN(true),'+(graph?' graph = STRING('+quote(graph)+'), adjacentTo = STRING('+quote([...adj].join(' '))+'),':''))
    lines.push('        },')
  }
  lines.push('    } } },','    Armies = {')
  for(const army of f.armies)lines.push(
    '        ['+quote(army)+'] = {',
    "            personality = '',",
    "            plans = '',",
    '            color = 0,',
    '            faction = 0,',
    '            Economy = { mass = 0, energy = 0 },',
    '            Alliances = {},',
    '            Units = GROUP {',
    "                orders = '',",
    "                platoon = '',",
    '                Units = {',
    "                    ['INITIAL'] = GROUP { orders = '', platoon = '', Units = {} },",
    '                },',
    '            },',
    "            PlatoonBuilders = { next_platoon_builder_id = '0', Builders = {} },",
    '        },'
  )
  lines.push('    },')
  for(const key of ['Areas','Chains','Props','Orders','Platoons'])lines.push('    '+key+' = {},')
  const next={area:1,queue:1,platoon:1,army:f.m+1,group:0,unit:0}
  for(const [key,value] of Object.entries(next))lines.push('    next_'+key+'_id = '+quote(value)+',')
  return [...lines,'}',''].join('\n')
}
export const script=[
  "local setup = import('/lua/sim/ScenarioUtilities.lua')",
  '',
  'function OnPopulate()',
  '    setup.InitializeArmies()',
  'end',
  '',
  'function OnStart(self)',
  'end',
  ''
].join('\n')
