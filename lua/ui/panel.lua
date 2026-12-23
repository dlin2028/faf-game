local box = Prototype(moho.control_methods,moho.bitmap_methods)
local text = Prototype(moho.control_methods,moho.text_methods)
function Place(c, x, y, w, h, z)
    c.Left:Set(x)
    c.Top:Set(y)
    c.Width:Set(w)
    c.Height:Set(h)
    c.Depth:Set(z)
    c:DisableHitTest()
    return c
end

function Fill(x, y, w, h, z, color)
    local c = box()
    InternalCreateBitmap(c, GetFrame(0))
    c:InternalSetSolidColor(color)
    return Place(c, x, y, w, h, z)
end

local family
function Label(x, y, size, color, value)
    local c = text()
    InternalCreateText(c, GetFrame(0))
    if not family then
        for _,font in ipairs({'Helvetica Neue', 'DejaVu Sans', 'segoeui'}) do
            c:SetNewFont(font, size)
            if c:GetStringAdvance('W') > c:GetStringAdvance('i') then
                family = font
                break
            end
        end
    end
    c:SetNewFont(family or 'DejaVu Sans', size)
    c:SetNewColor(color)
    c:SetText(value)
    return Place(c, x, y, size * 26, size * 1.4, 30)
end

function Image(x,y,w,h,z,path)
    local c=box()
    InternalCreateBitmap(c,GetFrame(0))
    c:SetNewTexture(path,0)
    return Place(c,x,y,w,h,z)
end

function Button(x,y,w,h,title,action,accent)
    local color=accent or 'ff243745'
    local back=Fill(x,y,w,h,17,color)
    local rule=Fill(x,y,w,1,18,'ff506671')
    local label=Label(x+10,y+math.floor((h-18)/2),15,'ffedf3f1',title)
    local hit=Fill(x,y,w,h,44,'00000000')
    hit:EnableHitTest()
    function hit:HandleEvent(e)
        if e.Type=='ButtonPress' then
            PlaySound({Bank="Kiln",Cue="Key"})
            action(e)
            return true
        elseif e.Type=='MouseEnter' then
            back:InternalSetSolidColor('ff376376')
        elseif e.Type=='MouseExit' then
            back:InternalSetSolidColor(color)
        end
    end
    return {label,hit,back,rule}
end

local edit=Prototype(moho.control_methods,moho.edit_methods)
function Input(x,y,w,h,initial,limit,change,enter)
    local c=edit()
    InternalCreateEdit(c,GetFrame(0))
    Place(c,x,y,w,h,38)
    c:SetNewFont(family or 'DejaVu Sans',17)
    c:SetNewForegroundColor('ffeff9f8')
    c:SetNewCaretColor('ff5be4cd')
    c:ShowBackground(false)
    c:SetMaxChars(limit)
    c:SetText(initial)
    c:EnableInput()
    c:EnableHitTest()
    function c:HandleEvent(event)
        if event.Type=='ButtonPress' then
            self:AcquireFocus()
            return true
        end
    end
    function c:OnTextChanged(value)
        if not self.accepting then change(value) end
    end
    function c:OnEnterPressed(value)
        self.accepting=true
        self:AbandonFocus()
        change(value)
        ForkThread(function()
            WaitSeconds(0)
            if not self.closed then
                self:SetText(value)
                self.accepting=false
                if enter then enter() end
            end
        end)
    end
    function c:OnEscPressed()
        self:AbandonFocus()
        return true
    end
    return c
end
