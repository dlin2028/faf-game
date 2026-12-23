-- Installed AI templates refer to categories absent from the one-runner catalog.
local empty = categories.LAND - categories.LAND
setmetatable(categories, {__index = function() return empty end})
