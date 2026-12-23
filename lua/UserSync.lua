function OnSync()
    if Sync and Sync.Nomad then
        local panel=import('/lua/ui/game/gamemain.lua').Nomad
        for id,state in pairs(Sync.Nomad) do panel[id]=state end
    end
    if Sync and Sync.Scores then import('/lua/ui/game/scoreaccum.lua').Record(Sync.Scores) end
    if Sync and Sync.Battle then import("/lua/ui/game/gamemain.lua").Battle=Sync.Battle end
    if Sync and Sync.Relay then
        import('/lua/ui/game/gamemain.lua').Relay = Sync.Relay
    end
end
