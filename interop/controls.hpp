// SPDX-License-Identifier: GPL-3.0-only
// Private datagram input for a local seat. Only a unit owned by this
// command source and a point in the Basin play area are accepted.
#pragma once
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <sys/socket.h>

namespace faf_game {
struct Move {
    std::uint32_t id;
    float x;
    float z;
};

template<class Live>
bool read_move(Live& game, double now, Move& move) {
    const char* descriptor = std::getenv("BASIN_INPUT_FD");
    if (!descriptor) return false;
    static int last = -1;
    if (game.shownBeat != last) {
        std::fflush(nullptr);
        last = game.shownBeat;
    }
    if (game.nextScheduled != game.schedule.size()) return false;
    const int fd = std::atoi(descriptor);
    if (fd < 3 || ::recv(fd, &move, sizeof move, MSG_DONTWAIT) != sizeof move) return false;
    if (!game.units.contains(move.id) || !(move.x >= 1 && move.x <= 127 &&
                                           move.z >= 1 && move.z <= 127)) return false;
    // The native live driver uses ordered successor selection, wrapping at the end.
    game.unitCursor = move.id - 1U;
    game.schedule.push_back({now, 1});
    return true;
}
}
