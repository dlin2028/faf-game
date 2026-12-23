#include <bit>
#include <charconv>
#include <cstring>
#include <sys/socket.h>
#include "highplain.h"

#define LIVE_Setup NativeSetup
#define LIVE_OnFrame NativeFrame
#define LIVE_OnSync NativeSync
#define LIVE_Finish NativeFinish
#include "headless/LiveLockstep.cpp"
#undef LIVE_Setup
#undef LIVE_OnFrame
#undef LIVE_OnSync
#undef LIVE_Finish

namespace scfa::headless {
namespace {
struct Move {
    std::uint32_t id;
    float x;
    float z;
};
static_assert(sizeof(Move) == 12);
struct Order {
    std::uint32_t op, count, target;
    float x, z;
    std::uint32_t option;
};
struct Packet {
    Order order;
    std::uint32_t units[highplain::maxUnits];
    char overflow;
};
static_assert(std::endian::native == std::endian::little);
static_assert(sizeof(Order) == 24 && offsetof(Packet, units) == 24);
bool highPlainInput = false;

bool valid(const Order& order, size_t size) {
    // Lua numbers are float32 in this build. Only real unit IDs in the
    // sixteen army slots fit here, never a fog-of-war contact ID.
    return order.op <= 8 && order.count <= highplain::maxUnits &&
        (order.count || order.op >= 3) &&
        size == sizeof(Order) + sizeof(std::uint32_t) * order.count &&
        (order.target == UINT32_MAX || order.target < (1u << 24)) &&
        order.option < (1u << 24) &&
        order.x >= 0 && order.x <= 2048 && order.z >= 0 && order.z <= 2048;
}

using Selection = moho::BVSet<moho::EntId, moho::EntIdUniverse>;

int issue(moho::ISTIDriver& driver, SLive& seat, const Order& order, const Selection& units) {
    if (order.op >= 3) {
        auto* state = ReplayLuaState();
        LuaPlus::LuaObject args(state);
        args.AssignNewTable(state, 0, 5);
        args.SetInteger("op", order.op);
        args.SetNumber("x", order.x);
        args.SetNumber("z", order.z);
        args.SetInteger("target", order.target == UINT32_MAX ? -1 : static_cast<int>(order.target));
        args.SetInteger("option", order.option);
        return driver.LuaSimCallback(highplain::callback, args, units);
    }
    using Type = moho::EUnitCommandType;
    constexpr Type native[] = {Type::UNITCOMMAND_Move, Type::UNITCOMMAND_Stop, Type::UNITCOMMAND_Patrol};
    moho::SSTICommandIssueData command{native[order.op]};
    constexpr std::uint32_t sourceStride = 1u << 24;
    command.nextCommandId = seat.source * sourceStride + seat.nextCommand++ % sourceStride;
    if (order.op != 1) {
        command.mTarget.mType = moho::EAiTargetType::AITARGET_Ground;
        command.mTarget.mPos = moho::math::Vector3f{order.x, 0.f, order.z};
    }
    return driver.IssueCommand(units, command, true);
}

int inputSocket() {
    const char* value = std::getenv("SWITCHYARD_FD");
    if (!value) return -1;
    int fd = -1;
    const char* end = value + std::strlen(value);
    const auto parsed = std::from_chars(value, end, fd);
    sockaddr_storage addr{};
    socklen_t size = sizeof(addr);
    int type = 0;
    socklen_t typeSize = sizeof(type);
    if (parsed.ec != std::errc{} || parsed.ptr != end || fd < 0 ||
        getsockname(fd, reinterpret_cast<sockaddr*>(&addr), &size) != 0 ||
        addr.ss_family != AF_UNIX ||
        getsockopt(fd, SOL_SOCKET, SO_TYPE, &type, &typeSize) != 0 || type != SOCK_DGRAM) {
        std::fputs("SWITCHYARD_FD requires a local datagram socket\n", stderr);
        std::_Exit(2);
    }
    return fd;
}

// The runner writes its observation after OnSync returns. Publish it on the
// next callback, including when two sync packets arrive in one frame.
bool pendingOutput = false;
void flushBeat() {
    if (pendingOutput) {
        std::fflush(nullptr);
        pendingOutput = false;
    }
}
}

std::expected<SLiveSetup, std::string> LIVE_Setup(const SLiveOptions& options) {
    const char* match = std::getenv("SWITCHYARD_HIGHPLAIN");
    const bool interactive = std::getenv("SWITCHYARD_FD") != nullptr;
    if (match && (!highplain::mounted || options.matchPath != match ||
                  !std::filesystem::path(match).is_absolute() || std::getenv("SWITCHYARD_SKIRMISH")))
        return std::unexpected("SWITCHYARD_HIGHPLAIN requires the exact match path and High Plain mount");
    if (interactive && highplain::mounted && !match)
        return std::unexpected("High Plain input requires SWITCHYARD_HIGHPLAIN");
    auto setup = NativeSetup(options);
    if (setup && interactive) {
        const auto map = std::string_view(setup->sessionInfo->mMapName.c_str());
        highPlainInput = map == highplain::terrain;
        if ((match != nullptr) != highPlainInput)
            return std::unexpected("input format does not match the loaded scenario");
    }
    return setup;
}

void LIVE_OnSync(const moho::SSyncData& packet) {
    flushBeat();
    NativeSync(packet);
    pendingOutput = true;
}

void LIVE_OnFrame(moho::ISTIDriver& driver) {
    flushBeat();
    NativeFrame(driver);
    static const int fd = inputSocket();
    if (fd < 0 || !sLive || !sLive->playing) return;

    auto& seat = *sLive;
    static const char* skirmish = std::getenv("SWITCHYARD_SKIRMISH");
    const bool wide = skirmish && seat.options.matchPath == skirmish &&
                      seat.options.matchPath.ends_with("/scmp_001.lua");
    for (int remaining = 64; remaining > 0; --remaining) {
        Packet packet;
        const auto received = recv(fd, &packet, sizeof(packet), MSG_DONTWAIT);
        if (received < 0) return;
        if (highPlainInput) {
            if (received < static_cast<ssize_t>(sizeof(Order)) || !valid(packet.order, received)) continue;
        } else {
            if (received != sizeof(Move)) continue;
            Move move;
            std::memcpy(&move, &packet, sizeof(move));
            if (wide) {
                if (!(move.x > 0 && move.x < 1024 && move.z > 0 && move.z < 1024)) continue;
            } else if (!(move.x >= 1 && move.x <= 127 && move.z >= 1 && move.z <= 127)) continue;
            packet.order = {0, 1, UINT32_MAX, move.x, move.z, 0};
            packet.units[0] = move.id;
        }
        Selection selection;
        bool allowed = true;
        for (unsigned i = 0; i < packet.order.count; ++i) {
            const auto id = packet.units[i];
            if (!seat.units.contains(id) || selection.Bits().Contains(id)) {
                allowed = false;
                break;
            }
            selection.Bits().Add(id);
        }
        if (!allowed) continue;
        seat.orders.push_back(SOrder{
            .seq = static_cast<std::uint32_t>(seat.orders.size()),
            .givenAt = SecondsSince(seat.playStart),
            .givenBeat = seat.shownBeat,
            .issueBeat = issue(driver, seat, packet.order, selection),
            .burst = 1,
        });
    }
}

void LIVE_Finish() {
    flushBeat();
    // The native link thread can drain the final sends while both peers exit.
    std::this_thread::sleep_for(std::chrono::milliseconds(250));
    NativeFinish();
}
}
