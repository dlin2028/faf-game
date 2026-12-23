-- The last factory order is the destination for its next rollout.
local Flag=Prototype(moho.world_mesh_methods)
local shown={}
local function factory(id)
    return id=='ueb0101' or id=='ueb0102' or id=='xnb0101'
end

function OnSelectionChanged(selection)
    local active={}
    for _,unit in ipairs(selection or {}) do
        if not unit:IsDead() and factory(unit:GetUnitId()) then
            local orders=unit:GetCommandQueue()
            local last=orders and orders[table.getn(orders)]
            if last and last.position then
                local id=unit:GetEntityId()
                local flag=shown[id]
                if not flag then
                    flag=Flag()
                    InternalCreateWorldMesh(flag)
                    flag:SetMesh{MeshName='/units/rally.scm',TextureName='/units/plating_albedo.dds',
                                 ShaderName='RallyPoint',UniformScale=1}
                    flag:SetHidden(false)
                end
                flag:SetStance(last.position)
                active[id]=flag
            end
        end
    end
    for id,flag in pairs(shown) do
        if not active[id] then flag:Destroy() end
    end
    shown=active
end
