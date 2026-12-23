-- Visit each live firing lane once and record the camera at capture time.
ForkThread(function()
    local camera=GetCamera('WorldCamera')
    for lane,name in ipairs({'kite','rook','anvil','cairn'}) do
        local x=23+42*lane
        local t=62+20*lane
        while GameTick()<t-15 do WaitSeconds(0) end
        camera:SnapTo({x,10,108},{2.25,.56},5)
        while GameTick()<t do WaitSeconds(0) end
        local c=camera:SaveSettings()
        LOG(string.format('INSPECT %s %d %.3f %.3f %.3f %.3f %.3f %.3f',
            name,GameTick(),c.Focus[1],c.Focus[2],c.Focus[3],c.Zoom,c.Heading,c.Pitch))
        ConExecute('Dump_Frame "'..folder..'/'..name..'"')
    end
end)
