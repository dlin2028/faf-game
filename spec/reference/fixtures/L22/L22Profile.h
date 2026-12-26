#pragma once
#include <string>
#include <string_view>

namespace l22 {
  inline constexpr std::string_view producer = "Supreme Commander v1.60.   6";
  inline constexpr char recordingHash[] = "dc5210132d508f3e335bfc28673613a7cfd1b787cb8ebc43e8b94eddd86050bc";
  inline constexpr char recipeHash[] = "cc0c7a738317709b869956738f4f30320cdedd7badb013056cea49d229e30c5b";
  inline std::string input;
  inline std::string_view authenticated;
  enum class Stage { closed, accepted, decoded, playing };
  inline Stage stage = Stage::closed;
}
