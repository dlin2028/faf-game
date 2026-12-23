// SPDX-License-Identifier: GPL-3.0-only
// Private datagram input for a local seat. Moves are three words. A build
// adds a fourth word selecting a blueprint from the approved unit roster.
#pragma once
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <cmath>
#include <sys/socket.h>
#include "moho/command/SSTICommandIssueData.h"
#include "moho/resource/RResId.h"
#include "moho/resource/blueprints/RUnitBlueprint.h"
#include "moho/sim/RRuleGameRules.h"
#include "moho/sim/Sim.h"
#include "moho/sim/SimDriver.h"

namespace faf_game {
struct Order {
    std::uint32_t id;
    float x;
    float z;
    std::uint32_t product;
};
static_assert(sizeof(Order) == 16);

inline moho::RUnitBlueprint* lookup(moho::ISTIDriver& driver, unsigned which) {
    constexpr const char* ids[] = {
        "ueb1101", "uab1101", "urb1101", "xsb1101",
        "ueb0101", "uab0101", "uel0105", "ual0105",
        "ueb1103", "uab1103"
    };
    if (which < 1 || which > sizeof(ids)/sizeof(ids[0])) return nullptr;
    const auto* sim = static_cast<moho::CSimDriver&>(driver).GetSimForReplayCheck();
    if (!sim || !sim->mRules) return nullptr;
    moho::RResId key{};
    key.name = ids[which-1];
    return sim->mRules->GetUnitBlueprint(key);
}

inline void target(moho::SSTICommandIssueData& data, const Order& order,
                   moho::RUnitBlueprint* blueprint) {
    if (blueprint && (order.product == 7 || order.product == 8)) {
        data.mTarget.mType = moho::EAiTargetType::AITARGET_None;
        data.mTarget.mPos = moho::math::Vector3f(0,0,0);
        data.mCommandType = moho::EUnitCommandType::UNITCOMMAND_BuildFactory;
        data.mBlueprint = blueprint;
        return;
    }
    auto& point = data.mTarget.mPos;
    point.x = order.x;
    point.z = order.z;
    if (blueprint) {
        data.mCommandType = moho::EUnitCommandType::UNITCOMMAND_BuildMobile;
        data.mBlueprint = blueprint;
        data.mCells.PushBack(blueprint->mFootprint.ToCellPos(point));
    }
}

template<class Live>
bool read_order(Live& game, double now, moho::ISTIDriver& driver, Order& order,
                moho::RUnitBlueprint*& blueprint) {
    const char* descriptor = std::getenv("BASIN_INPUT_FD");
    if (!descriptor) return false;
    static int last = -1;
    if (game.shownBeat != last) {
        std::fflush(nullptr);
        last = game.shownBeat;
    }
    if (game.nextScheduled != game.schedule.size()) return false;
    const int fd = std::atoi(descriptor);
    if (fd < 3) return false;
    const auto n = ::recv(fd, &order, sizeof order, MSG_DONTWAIT);
    if (n != 12 && n != 16) return false;
    const bool quarry = std::getenv("BASIN_QUARRY") != nullptr;
    const float edge = quarry ? 255.f : 127.f;
    if (!game.units.contains(order.id) || !(order.x >= 1 && order.x <= edge &&
                                            order.z >= 1 && order.z <= edge)) return false;
    if (n == 16) {
        blueprint = lookup(driver, order.product);
        if (!blueprint) return false;
        if (order.product >= 9 && (!quarry || order.x - std::floor(order.x) != .5f ||
                                   order.z - std::floor(order.z) != .5f)) return false;
        if (order.product <= 6 && (order.x != std::round(order.x) || order.z != std::round(order.z)))
            return false;
    }
    // The native live driver uses ordered successor selection, wrapping at the end.
    game.unitCursor = order.id - 1U;
    game.schedule.push_back({now, 1});
    return true;
}
}
