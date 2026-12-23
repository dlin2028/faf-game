local function marker(x)
    return {type='Blank Marker', position={x,10,128}, orientation={0,0,0}}
end
local function player()
    return {
        personality='', plans='', color=0, faction=0,
        Economy={mass=0,energy=0}, Alliances={},
        Units={type='GROUP',name='UNITS',Orders='',Platoon='',Units={}},
        PlatoonBuilders={Builders={}},
    }
end
Scenario = {
    Props = {}, Areas = {}, Chains = {}, Orders = {}, Platoons = {}, next_army_id='3',
    MasterChain={_MASTERCHAIN_={Markers={ARMY_1=marker(48), ARMY_2=marker(208)}}},
    Armies={ARMY_1=player(), ARMY_2=player()},
}
