-- Capture the first contact between the top two bases in the Caldera replay.
ForkThread(function()
    local camera=GetCamera('WorldCamera')
    local previous=0
    while GetGameTimeSeconds()<176 do
        local tick=math.floor(GetGameTimeSeconds()*10+.5)
        if tick>=1550 and tick<=1739 and tick>previous then
            local cfg=camera:SaveSettings()
            LOG(string.format('CLASH %d %.3f %.3f %.3f %.3f %.3f',
                tick,cfg.Focus[1],cfg.Focus[3],cfg.Zoom,cfg.Heading,cfg.Pitch))
            ConExecute('Dump_Frame "'..folder..'/'..string.format('%04d',tick)..'"')
            previous=tick
        end
        WaitSeconds(.01)
    end
end)
