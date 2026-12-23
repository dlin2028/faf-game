local starts = {}
local count = 16
for i=1,count do
    local x = math.mod(i,2)==1 and 76.5 or 180.5
    local z = 128.5 + (math.floor((i-1)/2) - (count/2-1)*.5)*30
    starts['ARMY_'..i]={type='Blank Marker',position={x,12,z},orientation={0,0,0}}
end
Scenario = {
    MasterChain={_MASTERCHAIN_={Markers=starts}}, Chains={}, Areas={}, Orders={}, Platoons={},
    Armies={},
}
for name, start in starts do
    Scenario.Armies[name] = {
        plans='', personality='', faction=0, color=0, Alliances={},
        Economy={mass=0, energy=0}, PlatoonBuilders={Builders={}},
        Units={type='GROUP', Units={INITIAL={type='GROUP', Units={}}}},
    }
end

for i=1,count do
    local p=starts['ARMY_'..i].position
    for j,off in ipairs({{8,7},{-8,7},{8,-7},{-8,-7}}) do
        starts['Mass_'..i..'_'..j] = {type='Mass',position={p[1]+off[1],12,p[3]+off[2]},orientation={0,0,0},resource=true,amount=100,size=1}
    end
end

Scenario.Props = {}
Scenario.Resources = {}
