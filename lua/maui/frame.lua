local methods = Prototype(moho.control_methods, moho.frame_methods)
Frame = setmetatable({}, {__call = function(_, name)
    local frame = methods()
    InternalCreateFrame(frame)
    return frame
end})
