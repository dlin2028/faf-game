if ScenarioInfo.Options.BasinWatch or ScenarioInfo.Options.BasinOpponent then
    import('/maps/basin/watch.lua').AssignComputers()
end

-- Both peers use the map's foot animation for the two mobile commanders.
-- The installed skeleton, weapon, target selection and firing state stay
-- with each player. The upper body is free for the arm and gun controllers.
local valley=import('/maps/basin/basin_script.lua')
OnPopulate=valley.OnPopulate

function SetStride()
    -- A moving Skipper fires from its arm. Give both sides the same
    -- leg-only stride, leaving that arm under the aiming controller.
    local path='/maps/march/uel0106.sca'
    assert(DiskGetFileInfo(path))
    GetUnitBlueprintByName('uel0106').Display.AnimationWalk=path
    local loaded={}
    for _,army in ipairs(ArmyBrains) do
        for _,unit in ipairs(army:GetListOfUnits(categories.COMMAND,false)) do
            local bp=unit:GetBlueprint()
            local id=bp.BlueprintId
            if (id=='uel0001' or id=='ual0001') and not loaded[id] then
                local clip='/maps/march/'..id..'.sca'
                assert(DiskGetFileInfo(clip))
                bp.Display.AnimationWalk=clip
                loaded[id]=true
                LOG('MARCH stride '..clip)
            end
        end
    end
end

function OnStart()
    SetStride()
    valley.OnStart()
end
