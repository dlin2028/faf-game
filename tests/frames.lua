-- Exercise the public camera and Ctrl-F console actions in a windowed game.
-- The caller supplies a separate output directory per implementation.
ForkThread(function()
    local camera=GetCamera('WorldCamera')
    camera:SnapTo({128,10,128},{math.pi,1.04},43)
    local last=0
    while GetGameTimeSeconds()<19 do
        local tick=math.floor(GetGameTimeSeconds()*10+.5)
        if tick>=72 and tick<=179 and tick>last then
            local cfg=camera:SaveSettings()
            LOG(string.format('FILM %d %.3f %.3f %.3f %.3f %.3f',
                tick,cfg.Focus[1],cfg.Focus[3],cfg.Zoom,cfg.Heading,cfg.Pitch))
            ConExecute('Dump_Frame "'..folder..'/'..string.format('%04d',tick)..'"')
            last=tick
        end
        WaitSeconds(.013)
    end
end)
