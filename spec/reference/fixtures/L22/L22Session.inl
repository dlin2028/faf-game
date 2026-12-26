#include "L22Profile.h"
#include <cstdio>

namespace moho {
  bool L22_BeginStockSession(const SWldSessionInfo& info) {
    if (l22::stage!=l22::Stage::decoded || !info.mIsReplay || info.mIsBeingRecorded || info.mIsMultiplayer ||
        sim_FafGameVersion!=0 || sReplayGameVersion!=0) return false;
    const auto scenario=SCFA_SessionScenarioText(info);
    std::string fixes;
    if (scenario.empty() || LaunchSimFixesText(scenario,fixes) || SCFA_LaunchHasFlowField(scenario) ||
        SCFA_LaunchOptionOn(scenario,kScfaInstantAssistOption)) return false;
    for (const auto& option:kScfaSimFixes) if (*option.mSwitch!=-1) return false;
    // These slots only express FAF releases and their fixes. The stock identity lives separately.
    sSessionGameVersion=0;
    gScfaSessionSimFixes=0u;
    NAV_ResetSession();
    l22::stage=l22::Stage::playing;
    std::fprintf(stderr,"L22 producer [%s] profile stock-only\n",l22::producer.data());
    return true;
  }
}
