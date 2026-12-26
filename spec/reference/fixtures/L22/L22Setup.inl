#include "L22Profile.h"
#include "scfa/core/streams/MemBufferStream.h"
#include <cstdio>

namespace moho {
  fa::auto_ptr<SWldSessionInfo> L22_OpenStockRecording() {
    const char* stage="admission";
    auto refuse=[&](){
      std::fprintf(stderr,"L22 setup refused at %s\n",stage);
      return fa::auto_ptr<SWldSessionInfo>();
    };
    if (l22::stage!=l22::Stage::accepted || l22::authenticated.size()!=6553) return refuse();
    try {
      stage="reader identity";
      auto disk=DISK_OpenFileRead(l22::input.c_str());
      if (!disk.get()) return refuse();
      std::array<char,6553> echoed{};
      scfa::BinaryReader(disk.get()).Read(echoed.data(),echoed.size());
      if (std::string_view(echoed.data(),echoed.size())!=l22::authenticated) return refuse();
      const char* p=l22::authenticated.data();
      scfa::MemBuffer<const char> view({},p,p+l22::authenticated.size());
      auto data=std::make_unique<scfa::MemBufferStream>(view);
      scfa::BinaryReader reader(data.get());
      stage="producer";
      fa::string version,separator,terrain;
      reader.ReadString(&version);
      if (version.view()!=l22::producer) return refuse();
      reader.ReadString(&separator);
      if (separator.view()!="\r\n") return refuse();
      std::array<char,13> banner{};
      reader.Read(banner.data(),banner.size());
      if (std::string_view(banner.data(),banner.size())!="Replay v1.9\r\n") return refuse();
      stage="terrain";
      reader.ReadString(&terrain);
      reader.ReadString(&separator);
      if (separator.view()!="\r\n\x1a" || _stricmp(terrain.c_str(),"/maps/scmp_039/scmp_039.scmap")) return refuse();
      auto launch=std::make_shared<LaunchInfoNew>();
      stage="tables";
      reader.ReadLengthPrefixedString(&launch->mGameMods);
      reader.ReadLengthPrefixedString(&launch->mScenarioInfo);
      const auto octet=[&](){
        std::uint8_t v=0;
        reader.ReadExact(v);
        return v;
      };
      stage="source";
      if (octet()!=1) return refuse();
      SSTICommandSource source{};
      source.mIndex=0;
      reader.ReadString(&source.mName);
      reader.ReadExact(source.mTimeouts);
      launch->mCommandSources.mSrcs.clear();
      AppendSSTICommandSource(launch->mCommandSources.mSrcs,source);
      if (octet()!=0 || data->VirtTell(scfa::Stream::ModeReceive)!=1295 || octet()!=4) return refuse();
      launch->mCheatsEnabled=false;
      launch->mArmyLaunchInfo.resize(4,ArmyLaunchInfo{});
      launch->mStrVec.clear();
      stage="authority";
      for (std::size_t ordinal=0;ordinal<4;ordinal++) {
        fa::string record;
        reader.ReadLengthPrefixedString(&record);
        launch->mStrVec.push_back(record);
        if (ordinal==1) {
          if (octet()!=0) return refuse();
          (void)launch->mArmyLaunchInfo[ordinal].mUnitSources.Add(0u);
        }
        if (octet()!=255) return refuse();
      }
      reader.ReadExact(launch->mInitSeed);
      launch->mCommandSources.mOriginalSource=-1;
      stage="settings";
      if (data->VirtTell(scfa::Stream::ModeReceive)!=2025 ||
          !LaunchInfoStringsDecode(*launch,launch->mStrVec)) return refuse();
      stage="local playback";
      fa::auto_ptr<SWldSessionInfo> info(new SWldSessionInfo());
      info->mMapName=terrain;
      (void)CopyLaunchInfoBasePtr(&info->mLaunchInfo,launch);
      info->mIsBeingRecorded=false;
      info->mIsReplay=true;
      info->mIsMultiplayer=false;
      info->mSourceId=255u;
      auto* manager=CLIENT_CreateClientManager(2u,nullptr,0,true);
      if (!manager) return refuse();
      info->mClientManager=manager;
      BVIntSet selected{};
      (void)selected.Add(0u);
      scfa::Stream* commands=data.release();
      auto* player=manager->CreateReplayClient(&commands,&selected);
      if (commands) delete commands;
      if (!player || !manager->CreateLocalClient("L22",1,1,255u)) return refuse();
      l22::stage=l22::Stage::decoded;
      std::fprintf(stderr,"L22 decoded stock header bytes 2025 armies 4 source 0\n");
      return info;
    } catch (const std::exception& error) {
      std::fprintf(stderr,"L22 native setup error at %s: %s\n",stage,error.what());
      return refuse();
    }
  }
}
