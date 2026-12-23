-- Observe handles allocated by the real interface, forwarding all calls.
local panel=import('/lua/ui/panel.lua')
local newButton,newField=panel.Button,panel.Input
local buttons,fields={},{}
function panel.Button(x,y,w,h,label,action,color)
    local parts=newButton(x,y,w,h,label,action,color)
    buttons[label]=parts[2]
    if w==106 and h==40 and x==201 then buttons['First queue item']=parts[2] end
    return parts
end
function panel.Input(x,y,w,h,initial,limit,change,submit)
    local field=newField(x,y,w,h,initial,limit,change,submit)
    fields[limit]=field
    return field
end
local function press(title,right)
    local hit=buttons[title]
    assert(hit and not hit.closed,'missing button '..title)
    assert(hit:HandleEvent({Type='ButtonPress',Modifiers={Left=not right,Right=right}}))
    LOG('PRESSED '..title)
    WaitSeconds(.4)
end
local function snap(stage)
    ConExecute('Dump_Frame "'..testFolder..'/'..stage..'"')
    WaitSeconds(.6)
end
