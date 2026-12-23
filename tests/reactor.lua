-- Let player orders start a duel. A destroyed reactor can take out the
-- other commander. Keep observing until even the last debris has expired.
local a=CreateUnitHPR('uel0001',1,80,10,108,0,0,0)
local b=CreateUnitHPR('uel0001',2,80,10,125,0,0,0)
a:SetFireState(1)
b:SetFireState(1)
local function sample(u,army)
    local stored=GetArmyBrain(army):GetEconomyStored('MASS')
    if u:BeenDestroyed() then return string.format('-1,-1,%g',stored) end
    return string.format('%d,%d,%g',u:GetFireState(),u:GetHealth(),stored)
end
ForkThread(function()
    for t=1,3000 do
        while GetGameTick()<t do coroutine.yield(1) end
        LOG(string.format('REACTOR tick=%d a=%s b=%s',GetGameTick(),sample(a,1),sample(b,2)))
    end
    local aliveA,aliveB=not a:BeenDestroyed(),not b:BeenDestroyed()
    local winner=0
    if aliveA and not aliveB then winner=1 end
    if aliveB and not aliveA then winner=2 end
    LOG(string.format('ENDREACTOR winner=%d',winner))
    EndGame()
end)
