#include "highplain.h"
#include "moho/lua/ScrLuaUserData.h"
#include "moho/sim/SimPrivate2.h"

namespace {
const char* orderModule(moho::Sim& sim, const char* name, const auto& selection, const char* original) {
    if (!highplain::mounted || !name || std::string_view(name) != highplain::callback)
        return original;
    const auto map = sim.mLuaState->GetGlobals().Lookup("ScenarioInfo.map");
    if (!map.IsString() || std::string_view(map.GetString()) != highplain::terrain)
        return original;

    const unsigned source = sim.mCurCommandSource;
    bool allowed = source < 2 && source < sim.mArmiesList.size() &&
        sim.mArmiesList[source] &&
        sim.mArmiesList[source]->mVarDat.mValidCommandSources.Contains(source);
    unsigned count = 0;
    selection.ForEachValue([&](unsigned id) {
        const auto* entity = FindEntityById(sim.mEntityDB, static_cast<moho::EntId>(id));
        if (++count > highplain::maxUnits || (entity && entity->GetArmyIndex() != sim.mCurCommandSource))
            allowed = false;
    });
    if (!allowed)
        throw lua_RuntimeError(lua::lua_Error(sim.mLuaState->m_state, LUA_ERRRUN,
                                             "Unauthorized High Plain selection"));
    return "/maps/highplain/highplain_orders.lua";
}
}

// Sim::LuaSimCallback imports a single module. Keep its argument decoding,
// selection, routing, Lua error handling and every other callback intact.
#define SCR_Import(state, path) SCR_Import(state, orderModule(*this, callbackName, entities, path))
#include "moho/sim/Sim.cpp"
#undef SCR_Import
