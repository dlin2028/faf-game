#include <charconv>
#include <cstring>
#include <sys/socket.h>

#define LIVE_OnFrame NativeFrame
#define LIVE_OnSync NativeSync
#define LIVE_Finish NativeFinish
#include "headless/LiveLockstep.cpp"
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
        Move move;
        char bytes[sizeof(move) + 1];
        const auto received = recv(fd, bytes, sizeof(bytes), MSG_DONTWAIT);
        if (received < 0) return;
        if (received != sizeof(move)) continue;
        std::memcpy(&move, bytes, sizeof(move));
        if (wide) {
            if (!(move.x > 0 && move.x < 1024 && move.z > 0 && move.z < 1024)) continue;
        } else if (!(move.x >= 1 && move.x <= 127 && move.z >= 1 && move.z <= 127)) continue;
        if (!seat.units.contains(move.id)) continue;

        moho::BVSet<moho::EntId, moho::EntIdUniverse> selection;
        selection.Bits().Add(move.id);
        moho::SSTICommandIssueData command{moho::EUnitCommandType::UNITCOMMAND_Move};
        constexpr std::uint32_t sourceStride = 1u << 24;
        command.nextCommandId = seat.source * sourceStride + seat.nextCommand++ % sourceStride;
        command.mTarget.mType = moho::EAiTargetType::AITARGET_Ground;
        command.mTarget.mPos = moho::math::Vector3f{move.x, 0.f, move.z};
        seat.orders.push_back(SOrder{
            .seq = static_cast<std::uint32_t>(seat.orders.size()),
            .givenAt = SecondsSince(seat.playStart),
            .givenBeat = seat.shownBeat,
            .issueBeat = static_cast<int>(driver.IssueCommand(selection, command, true)),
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
