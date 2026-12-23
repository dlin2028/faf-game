#pragma once

namespace highplain {
inline constexpr char terrain[] = "/maps/highplain/highplain.scmap";
inline constexpr char callback[] = "HighPlainOrder";
inline constexpr unsigned maxUnits = 128;
// Set at startup, before the simulation starts any workers.
inline bool mounted = false;
}
