#pragma once
#include "Shape.h"

namespace l10::test {
using namespace std::literals;
constexpr auto join = "\x04\1Type\0\1AddPlayer\0\1Name\0\1South\0\x05"sv;
constexpr auto option = "\x04\1Type\0\1SetAvailableMods\0\1Mods\0\4\1key\0\3\0\5\5"sv;
constexpr auto number = "\x04\1Type\0\1GameInfo\0\0\0\0\0\0\2\5"sv;
constexpr auto sameZero = "\x04\1Type\0\1GameInfo\0\0\0\0\0\0\2\0\0\0\0\x80\2\5"sv;
constexpr bool incomplete(std::string_view s) {
  for (std::size_t n=0; n<s.size(); ++n) if (scan(s.substr(0,n)).valid) return false;
  return true;
}
static_assert(incomplete(join) && incomplete(option));
static_assert(scan(join).valid && scan(join).event=="AddPlayer" && scan(join).root==2 && scan(join).total==2);
static_assert(scan(option).valid && scan(option).event=="SetAvailableMods" && scan(option).total==3);
static_assert(scan(number).valid && !scan(sameZero).valid);
static_assert(!scan("\4\1Type\0\1AddPlayer\0\5\0"sv).valid);
static_assert(!scan("\4\1Type\0\1AddPlayer\0\1Type\0\1AddPlayer\0\5"sv).valid);
static_assert(!scan("\4\1Type\0\1AddPlayer\0\1a\0\5"sv).valid);
static_assert(!scan("\4\1Type\0\1AddPlayer\0\1a\0\3\2\5"sv).valid);
static_assert(!scan("\4\1Type\0\1AddPlayer\0\1a\0\0\0\0\x80\x7f\5"sv).valid);
static_assert(!scan("\4\1Type\0\1AddPlayer\0\1a\0\6\5"sv).valid);
static_assert(!scan("\4\1Type\0\2\5"sv).valid && !scan("\4\5"sv).valid);
static_assert(!scan("\4\1Type\0\1AddPlayer\0\2\2\5"sv).valid);
static_assert(!scan("\4\1Type\0\1AddPlayer\0\4\5\2\5"sv).valid);
static_assert(scan("\4\1Type\0\1Private\0\5"sv).event=="other");
static_assert(scan("\4\1Type\0\1AddPlayer\0\1Name\0\1South\0\5"sv).unseen==0);
static_assert(scan("\4\1Type\0\1CPUBenchmark\0\1Private\0\2\5"sv).unseen==1);
static_assert(scan("\4\1Type\0\1SlotAssigned\0\5"sv).event=="SlotAssigned");
constexpr bool limit(unsigned n,unsigned max) {
  std::array<char,1024+32> buf{};
  constexpr auto prefix = "\4\1Type\0\1"sv;
  std::size_t p=0;
  for (char ch:prefix) buf[p++]=ch;
  for (unsigned k=0;k<n;++k) buf[p++]='X';
  buf[p++]=0; buf[p++]=5;
  return scan({buf.data(),p}).valid==(n<=max);
}
static_assert(limit(1024,1024) && limit(1025,1024));
constexpr bool depth(unsigned levels) {
  std::array<char,128> buf{};
  std::size_t p=0;
  for (char ch:"\4\1Type\0\1AddPlayer\0"sv) buf[p++]=ch;
  for (unsigned k=1;k<levels;++k) {buf[p++]=1;buf[p++]=0;buf[p++]=4;}
  for (unsigned k=0;k<levels;++k) buf[p++]=5;
  return scan({buf.data(),p}).valid;
}
static_assert(depth(8) && !depth(9));
}
