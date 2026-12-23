// SPDX-License-Identifier: GPL-3.0-only
// Private datagram input for a local seat. Moves are three words. A build
// adds a fourth word selecting a generator from the approved unit roster.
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
    std::uint32_t generator;
};
static_assert(sizeof(Order) == 16);

inline moho::RUnitBlueprint* plant(moho::ISTIDriver& driver, unsigned which) {
    constexpr const char* ids[] = {"ueb1101", "uab1101", "urb1101", "xsb1101"};
    if (which < 1 || which > 4) return nullptr;
    const auto* sim = static_cast<moho::CSimDriver&>(driver).GetSimForReplayCheck();
    if (!sim || !sim->mRules) return nullptr;
    moho::RResId key{};
    key.name = ids[which-1];
    return sim->mRules->GetUnitBlueprint(key);
}

inline void target(moho::SSTICommandIssueData& data, const Order& order,
                   moho::RUnitBlueprint* blueprint) {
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
    if (!game.units.contains(order.id) || !(order.x >= 1 && order.x <= 127 &&
                                            order.z >= 1 && order.z <= 127)) return false;
    if (n == 16) {
        blueprint = plant(driver, order.generator);
        if (!blueprint || order.x != std::round(order.x) || order.z != std::round(order.z))
            return false;
    }
    // The native live driver uses ordered successor selection, wrapping at the end.
    game.unitCursor = order.id - 1U;
    game.schedule.push_back({now, 1});
    return true;
}
}
