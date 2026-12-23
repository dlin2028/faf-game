local modules = {}
function import(path)
    local key = string.lower(path)
    if modules[key] then return modules[key] end
    local env = setmetatable({}, {__index = _G})
    modules[key] = env
    doscript(key, env)
    return env
end

function Prototype(...)
    local methods = {}
    for _, base in ipairs({...}) do
        for k, v in pairs(base) do methods[k] = v end
    end
    methods.__index = methods
    return setmetatable(methods, {__call = function(class)
        return setmetatable({}, class)
    end})
end

function table.copy(source)
    local t = {}
    for k,v in pairs(source) do t[k]=v end
    return t
end

