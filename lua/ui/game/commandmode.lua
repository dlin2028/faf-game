local active={}
function GetCommandMode()
    return active
end
function StartCommandMode(mode,data)
    active={mode,data}
end
function EndCommandMode(cancelled)
    active={}
    import('/lua/ui/game/gamemain.lua').Hint('')
end
function OnCommandIssued(command)
    LOG('Order ',command.CommandType)
    if not IsKeyDown('SHIFT') then EndCommandMode(false) end
end
