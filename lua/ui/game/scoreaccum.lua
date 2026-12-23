-- The engine also consults scoreData when a player leaves the session.
scoreData={interval=30,current={},history={}}

function Record(sample)
    local armies=GetArmiesTable().armiesTable
    for i,record in ipairs(sample.armies) do
        record.name=armies[i] and armies[i].nickname or 'Army '..i
    end
    scoreData.current=sample.armies
    table.insert(scoreData.history,sample)
end

function Summary()
    local hp={0,0}
    for _,record in ipairs(scoreData.current) do
        hp[record.team]=hp[record.team]+record.general.score
    end
    if scoreData.current[1] then
        return string.format('Army HP     %d     /     %d',hp[1],hp[2])
    end
    return ''
end
