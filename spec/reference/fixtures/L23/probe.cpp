#include "scfa/core/reflection/Reflection.h"
#include "moho/lua/CScrLuaInitForm.h"
#include "moho/misc/StartupHelpers.h"
#include "moho/resource/ResourceManager.h"
#include "moho/serialization/PrefetchHandleBase.h"
#include "moho/serialization/CPrefetchSet.h"
#include "moho/render/d3d/CD3DTextureResourceFactory.h"
#include "moho/render/d3d/RD3DTextureResource.h"
#include "lua/LuaObject.h"
#include <cstdio>
#include <cstring>
#include <windows.h>

namespace moho { void L23_UseMemoryProfile(); }

static bool bound(const char* symbol) {
  for(auto* p=moho::SCR_UserLuaInitSet().mForms;p;p=p->mNextInSet) {
    if(p->mName && std::strcmp(p->mName,symbol)==0) return true;
  }
  return false;
}

#if L23_GETTER
static bool lookup(const char* key,int expected) {
  LuaPlus::LuaState state(LuaPlus::LuaState::LIB_BASE);
  moho::func_GetPreference_LuaFuncDef()->Run(&state);
  const auto getter=state.GetGlobal("GetPreference");
  if(!getter.IsFunction())return false;
  getter.PushStack(&state);
  (void)LuaPlus::PushStringAndCaptureStackObject(&state,key);
  (void)state.PushNumber(19.0f);
  lua_call(state.m_state,2,1);
  return state.Stack(-1).GetInteger()==expected;
}
#endif

int main(int argc,char**) {
  SetErrorMode(SEM_FAILCRITICALERRORS|SEM_NOGPFAULTERRORBOX|SEM_NOOPENFILEERRORBOX);
  if(argc!=1)return 64;
  scfa::REF_RegisterAllTypes();
  moho::RES_EnsureResourceManager();
  moho::RES_ActivatePendingFactories();
  moho::L23_UseMemoryProfile();
  auto* prefs=moho::USER_GetPreferences();
  if(!prefs||prefs->GetInteger(fa::string("version.major"),0)!=1)return 2;
  if(!prefs->GetStr1()->empty()||!prefs->GetStr2()->empty())return 3;
  if(moho::RES_FindPrefetchType("invalid_l23_kind") || moho::RES_FindPrefetchType("batch_textures"))return 4;
  if(!moho::RES_FindPrefetchType("models") || !moho::RES_FindPrefetchType("anims"))return 5;
  auto* type=moho::RES_FindPrefetchType("d3d_textures");
#if L23_RESOURCE
  if(!type || type!=scfa::RTypeOf<moho::RD3DTextureResource>())return 6;
  auto* factory=moho::RES_GetResourceManager()->FindFactory(type);
  if(factory!=&moho::gTextureResourceFactory)return 7;
  if(factory->mPrefetchType!=scfa::RTypeOf<scfa::MemBuffer<const char>>())return 8;
  LuaPlus::LuaState state(LuaPlus::LuaState::LIB_BASE);
  LuaPlus::LuaObject table(&state),empty(&state);
  table.AssignNewTable(&state,0,1);
  empty.AssignNewTable(&state,0,0);
  table.SetObject("d3d_textures",empty);
  moho::CPrefetchSet set;
  set.Update(table,&state);
  if(!set.mHandles.empty())return 16;
  constexpr char file[]="l23-private-synthetic.dds";
  constexpr char bytes[]="fixture";
  HANDLE f=CreateFileA(file,GENERIC_WRITE,0,nullptr,CREATE_NEW,FILE_ATTRIBUTE_NORMAL,nullptr);
  if(f==INVALID_HANDLE_VALUE)return 17;
  DWORD n=0;
  const bool wrote=WriteFile(f,bytes,sizeof(bytes),&n,nullptr)&&n==sizeof(bytes);
  CloseHandle(f);
  if(!wrote)return 18;
  auto payload=moho::gTextureResourceFactory.PreloadImpl(file);
  if(!payload||payload->Size()!=sizeof(bytes)||std::memcmp(payload->mBegin,bytes,sizeof(bytes)))return 19;
  auto item=moho::gTextureResourceFactory.LoadFromImpl(file,payload);
  if(!item||item->mBaseTex||item->mContext.DataSizeBytes()!=sizeof(bytes)||
     std::memcmp(item->mContext.dataBuffer_.mBegin,bytes,sizeof(bytes)))return 9;
#if L23_DEVICE_NEGATIVE
  (void)item->GetTextureSizeInBytes();
  return 10;
#endif
#else
  if(type)return 11;
#endif
  if(bound("SetPreference")||bound("GetOptions"))return 12;
#if L23_GETTER
  if(!bound("GetPreference"))return 13;
  if(!lookup("version.major",1)||!lookup("absent",19))return 14;
#else
  if(bound("GetPreference"))return 15;
#endif
  std::puts("L23 probe passed");
  return 0;
}
