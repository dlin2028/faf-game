-- Let the paid upgrades and the first volley run at accelerated speed.
-- Slow down to capture every tick of the heavy volley. All camera work stays in UI.
ForkThread(function()
    local cam=GetCamera('WorldCamera')
    cam:SnapTo({150,10,120},{1.35,.55},26)
    while GameTick()<5800 do WaitSeconds(0) end
    SetGameSpeed(-4)
    local last=0
    while GameTick()<6020 do
        local t=GameTick()
        if t>=5890 and t>last then
            local s=cam:SaveSettings()
            LOG(string.format('SALVO %d %.3f %.3f %.3f %.3f %.3f %.3f',
                t,s.Focus[1],s.Focus[2],s.Focus[3],s.Zoom,s.Heading,s.Pitch))
            ConExecute('Dump_Frame "'..folder..'/'..string.format('%04d',t)..'"')
            last=t
        end
        WaitSeconds(0)
    end
end)
