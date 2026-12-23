function GetKeyMappings()
    return {
        A='StartCommandMode order RULEUCC_Attack',
        M='StartCommandMode order RULEUCC_Move',
        P='StartCommandMode order RULEUCC_Patrol',
        E='StartCommandMode order RULEUCC_Reclaim',
        G='StartCommandMode order RULEUCC_Guard',
        F="UI_Lua import('/lua/ui/game/gamemain.lua').PlaceStructure('factory')",
        D="UI_Lua import('/lua/ui/game/gamemain.lua').PlaceStructure('generator')",
        S="UI_Lua import('/lua/ui/game/gamemain.lua').StopOrders()",
        Esc="UI_Lua import('/lua/ui/game/commandmode.lua').EndCommandMode(true)",
    }
end
