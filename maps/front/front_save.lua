local starts = {
    ARMY_1={type='Blank Marker', position={46.5,12,64.5}, orientation={0,0,0}},
    ARMY_2={type='Blank Marker', position={81.5,12,64.5}, orientation={0,0,0}},
    ARMY_3={type='Blank Marker', position={15.5,12,17.5}, orientation={0,0,0}},
    ARMY_4={type='Blank Marker', position={112.5,12,17.5}, orientation={0,0,0}},
    ARMY_5={type='Blank Marker', position={15.5,12,33.5}, orientation={0,0,0}},
    ARMY_6={type='Blank Marker', position={112.5,12,33.5}, orientation={0,0,0}},
    ARMY_7={type='Blank Marker', position={15.5,12,49.5}, orientation={0,0,0}},
    ARMY_8={type='Blank Marker', position={112.5,12,49.5}, orientation={0,0,0}},
    ARMY_9={type='Blank Marker', position={15.5,12,65.5}, orientation={0,0,0}},
    ARMY_10={type='Blank Marker', position={112.5,12,65.5}, orientation={0,0,0}},
    ARMY_11={type='Blank Marker', position={15.5,12,81.5}, orientation={0,0,0}},
    ARMY_12={type='Blank Marker', position={112.5,12,81.5}, orientation={0,0,0}},
    ARMY_13={type='Blank Marker', position={15.5,12,97.5}, orientation={0,0,0}},
    ARMY_14={type='Blank Marker', position={112.5,12,97.5}, orientation={0,0,0}},
    ARMY_15={type='Blank Marker', position={15.5,12,113.5}, orientation={0,0,0}},
    ARMY_16={type='Blank Marker', position={112.5,12,113.5}, orientation={0,0,0}},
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
