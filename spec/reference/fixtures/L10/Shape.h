#pragma once
#include <array>
#include <cstdint>
#include <string_view>

namespace l10 {
using View = std::string_view;

constexpr View fields[] = {
  "Type", "Mods", "AvailableMods", "GameMods", "Name", "PlayerName", "PlayerColor", "Color",
  "Team", "ArmyColor", "Faction", "StartSpot", "Human", "Ready", "Observer", "OwnerID",
  "PlayerOptions", "Options", "Player", "Slot", "GameInfo", "GameOptions", "Observers", "Score",
  "CPU", "Benchmark", "Data", "UID", "ID", "PlayerID", "Army", "Version"
};
constexpr View events[] = {"SetAvailableMods","AddPlayer","GameInfo","CPUBenchmark","SlotAssigned"};

struct Result {
  bool valid=false;
  View event="invalid";
  unsigned root{},total{},unseen{};
  std::array<unsigned,6> keys{};
};

class Inspector {
  struct Key {
    unsigned tag{};
    View text;
    std::uint32_t n{};
    constexpr bool operator==(const Key&) const = default;
  };

  View left;
  Result out;
  std::array<Key,512> stack{};
  unsigned used=0;

  constexpr unsigned peek() const {return left.empty()?256u:static_cast<unsigned char>(left.front());}
  constexpr bool atom(Key& k) {
    k.tag=peek();
    if (k.tag>3) return false;
    left.remove_prefix(1);
    if (k.tag==0) {
      if (left.size()<4) return false;
      for (unsigned n=0;n<4;++n) {k.n|=peek()<<(8*n);left.remove_prefix(1);}
      if ((k.n&0x7fffffffu)==0) k.n=0;
      return (k.n&0x7f800000u)!=0x7f800000u;
    }
    if (k.tag==1) {
      auto size=left.find(char{});
      if (size>1024) return false;
      k.text=left.substr(0,size);
      left.remove_prefix(size+1);
    }
    if (k.tag==3) {
      k.n=peek();
      if (k.n>1) return false;
      left.remove_prefix(1);
    }
    return true;
  }

  constexpr bool rootEntry(const Key& key,unsigned tag,const Key& value) {
    ++out.root;
    unsigned bit=1;
    for (auto name:fields) {
      if (key.tag==1 && name==key.text) {
        if (name=="Type") {
          if (tag!=1) return false;
          out.event="other";
          for (auto expected:events) if (value.text==expected) out.event=expected;
        }
        out.keys[tag]|=bit;
        return true;
      }
      bit<<=1;
    }
    ++out.unseen;
    return true;
  }

  constexpr bool table(unsigned depth) {
    if (depth>8 || peek()!=4) return false;
    left.remove_prefix(1);
    const unsigned begin=used;
    while (peek()!=5) {
      if (++out.total>stack.size()) return false;
      Key key{};
      if (!atom(key) || key.tag==2) return false;
      for (unsigned i=begin;i<used;++i) if (stack[i]==key) return false;
      stack[used++]=key;
      unsigned tag=peek();
      Key value{};
      if (!(tag==4 ? table(depth+1) : atom(value))) return false;
      if (depth==1 && !rootEntry(key,tag,value)) return false;
    }
    left.remove_prefix(1);
    used=begin;
    return true;
  }

public:
  constexpr explicit Inspector(View s):left(s) {}
  constexpr Result read() {
    if (left.size()>8192 || !table(1) || !left.empty() || out.event=="invalid") return {};
    out.valid=true;
    return out;
  }
};

constexpr Result scan(View s) {return Inspector(s).read();}
}
