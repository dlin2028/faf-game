local points={}
local armies={}
local n=ScenarioInfo.size[1]
local slots=n==4096 and 16 or 2
for i=1,slots do
    local army='ARMY_'..i
    local x=i%2==1 and (n==256 and 48 or 1250) or (n==256 and 208 or 2846)
    local z=n==256 and 128 or 256+512*math.floor((i-1)/2)
    points[army]={type='Blank Marker',position={x,10,z},orientation={0,0,0}}
    armies[army]={personality='',plans='',color=0,faction=0,Economy={mass=0,energy=0},
        Alliances={},Units={type='GROUP',name='UNITS',Orders='',Platoon='',Units={}},
        PlatoonBuilders={Builders={}}}
end
Scenario={Props={},Areas={},Chains={},Orders={},Platoons={},next_army_id=tostring(slots+1),
    MasterChain={_MASTERCHAIN_={Markers=points}},Armies=armies}
