-- Typed scenario values become ordinary Lua values before simulation.
function STRING(value) return value end
function BOOLEAN(value) return value end
function FLOAT(value) return value end
function INT(value) return value end
function GROUP(value) return value end
function VECTOR3(x,y,z) return type(x) == "table" and x or {x,y,z} end
function RECTANGLE(x1,z1,x2,z2) return type(x1) == "table" and x1 or {x1,z1,x2,z2} end
