local room=import('/lua/ui/lobby/lobby.lua')
local hasNomads=import('/lua/Variant.lua').Nomads
local function waitReady(expected,version)
    while room.State().phase~='paired' or room.State().ready~=expected
        or room.State().version~=version do
        assert(not room.State().error,tostring(room.State().error))
        WaitSeconds(.15)
    end
    WaitSeconds(.45)
    LOG('ROSTER '..version..' ready='..tostring(expected))
end
ForkThread(function()
    import('/lua/ui/uimain.lua').SetNetwork(true)
    WaitSeconds(.6)
    local host=address==''
    fields[18]:SetText(host and 'Beacon' or 'Skylark')
    if host then
        if hasNomads then press('Nomads') end
        press('Host match')
        snap('waiting')
        waitReady(true,1)
        if hasNomads then
            press('Kiln')
            waitReady(false,2)
            waitReady(true,2)
        end
        snap('ready')
        press('Start match')
    else
        if hasNomads then press('Nomads') end
        fields[96]:SetText(address)
        snap('join')
        press('Join match')
        waitReady(false,1)
        snap('paired')
        press('Ready')
        if hasNomads then
            waitReady(false,2)
            press('Ready')
        end
    end
end)
