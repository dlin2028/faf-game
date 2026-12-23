-- Derived layout values subscribe to inputs on first evaluation. A clean
-- branch fires its change notification once, even after several writes.
local current
local methods = {}
local meta = {__index=methods}
local function dirty(var)
    if var[1] == nil then return end
    var[1] = nil
    if var.OnDirty then var:OnDirty() end
    for listener in pairs(var.listeners) do dirty(listener) end
end

function methods:Set(value)
    if value == self[1] and not self.derive then return end
    dirty(self)
    if type(value) == 'function' then
        self.derive = value
    else
        self.derive = nil
        self[1] = value
    end
end

methods.SetFunction = methods.Set
function methods:Destroy()
    self.derive = nil
    self.listeners = {}
end

function meta.__call(var)
    if current then var.listeners[current] = true end
    if var[1] == nil and var.derive then
        local restore = current
        current = var
        var[1] = var.derive()
        current = restore
    end
    return var[1]
end

function Create(initial)
    local var = setmetatable({listeners=setmetatable({}, {__mode='k'})}, meta)
    var:Set(initial)
    return var
end
