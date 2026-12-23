local starts = {
    ARMY_1={type='Blank Marker', position={24.5,12,64.5}, orientation={0,0,0}},
    ARMY_2={type='Blank Marker', position={103.5,12,64.5}, orientation={0,0,0}},
    ARMY_3={type='Blank Marker', position={24.5,12,100.5}, orientation={0,0,0}},
    ARMY_4={type='Blank Marker', position={103.5,12,100.5}, orientation={0,0,0}},
}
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
Scenario.Props = {}
Scenario.Resources = {}
