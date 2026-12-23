-- Keep lobby and replay indices stable. Only advertise playable keys.
Factions={{Key='kiln'}}
if import('/lua/Variant.lua').Nomads then
    for i=2,4 do Factions[i]={} end
    Factions[5]={Key='nomads'}
end
