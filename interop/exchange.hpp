// SPDX-License-Identifier: GPL-3.0-only
// Two-player, opt-in rules negotiation for the Basin headless experiment.
#pragma once
#include <array>
#include <cerrno>
#include <cstdio>
#include <cstdlib>
#include <string>
#include <string_view>
#include <sys/socket.h>
#include <unistd.h>
#include "catalog_pins.hpp"

namespace faf_game {
[[noreturn]] inline void reject(const char* reason) {
    std::fprintf(stderr, "BASIN rejected: %s\n", reason);
    std::fflush(stderr);
    std::_Exit(65);
}

inline void transfer(int fd, char* next, size_t left, bool sending) {
    while (left) {
        auto count = sending ? ::send(fd, next, left, 0) : ::recv(fd, next, left, 0);
        if (count < 0 && errno == EINTR) continue;
        if (count <= 0) reject("incomplete catalog exchange");
        left -= count;
        next += count;
    }
}

inline void validate(std::string_view report, char role) {
    if (report.size() != 97 || report.front() != role) reject("wrong peer");
    if (report.substr(1, 64) != profile_id) reject("different profiles");
    const auto expected = role == 'i' ? independent : reference;
    if (report.substr(65) != expected) reject("unapproved native rules");
}

// Called only after the entire native rules checksum has been finalized and logged.
// A successful handshake commits BOTH real reports in seat order to the first beat.
// Subsequent sim checksums, comparisons, and desync reporting run unchanged.
template <class Context>
void negotiate(Context& context) {
    const char* descriptor = std::getenv("BASIN_CONNECTED_FD");
    if (!descriptor) return;
    const char* roles = std::getenv("BASIN_ROLES");
    const char* seat = std::getenv("BASIN_SEAT");
    if (!roles || !seat || std::string_view(roles).size() != 2 ||
        std::string_view(roles).find_first_not_of("rid") != std::string_view::npos ||
        std::string_view(seat).size() != 1 || (*seat != '0' && *seat != '1'))
        reject("invalid match");
    const int fd = std::atoi(descriptor);
    if (fd < 3) reject("invalid socket");
    const int local = *seat - '0';
    std::array<std::string, 2> reports;
    const auto raw = context.Digest().ToString();
    reports[local] = std::string(1, roles[local]) + profile_id + raw.c_str();
    validate(reports[local], roles[local]);
    reports[1-local].resize(reports[local].size());
    transfer(fd, reports[local].data(), reports[local].size(), true);
    transfer(fd, reports[1-local].data(), reports[1-local].size(), false);
    ::close(fd);
    validate(reports[1-local], roles[1-local]);

    Context opening{};
    opening.Reset();
    opening.Update(std::string("faf-game/basin-1/") + reports[0] + reports[1]);
    context = opening;
    std::fprintf(stderr, "BASIN seat=%d native=%s peer=%s opening=%s\n", local,
                 raw.c_str(), reports[1-local].c_str()+65, context.Digest().ToString().c_str());
    std::fflush(stderr);
}
}
