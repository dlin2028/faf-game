export const pins={
  'moho/misc/StartupHelpers.cpp':'7985ccbcd1f6e15e80001a61b8826bd84185122dcf12f141cd329642bcdc81aa',
  'moho/app/StartupClientHelpers.cpp':'c50f772b9cb4f33e041c44f4b26ed51f6aaf6a39a382636b672fa3c3653e9358',
  'moho/render/ID3DTextureSheet.cpp':'51b14f56d548193a9dc8ad6dc80b1cccf8ff030f09253270d71a5d1712afbb75',
  'moho/render/ID3DTextureSheetTypeInfo.cpp':'c18744d77683a2222ab4c3006e520805c01c9af11cf562eff78244821da46a06',
  'moho/render/d3d/CD3DTextureResourceFactory.cpp':'c86dcd241085accbd5132e87c75dc7c2b9450d7f41190e5eed0ca035d3ce2711',
  'moho/render/d3d/RD3DTextureResourceTypeInfo.cpp':'6402ad83967cb7ac1b9832d76842628e9c41b6075fa209cee814007e1b09710c',
  'moho/render/d3d/RD3DTextureResource.cpp':'c988d9918df3f80346e6986029dbefdfd57046317c01358d20b9c0fe6a9c9321',
  'scfa/gal/ContextInterfaces.cpp':'ef4897b115033f833e030097e43ec83bffce9e8e0cce1b00fa4b5026d71c5bbf',
  'moho/serialization/CPrefetchSet.cpp':'117963b09c226376032ba594a7a50c624439066d6a18dc154fcebb8298bf12ea'
}

export function unit(name,source) {
  const lines=source.replaceAll('\r\n','\n').split('\n')
  const from=(first,last=lines.length)=>lines.slice(first-1,last).join('\n')
  const compose=(...segments)=>[...segments,''].join('\n')
  const isolatedEnd=code=>'  std::fflush(stderr);\n  std::_Exit('+code+');'
  const header=from(1,2)
  switch(name) {
    case 'StartupHelpers.cpp':
      return compose(from(1,3933),
        'namespace moho {',
        'void L23_UseMemoryProfile() {',
        from(3942,3942),from(4013,4013),from(4017,4020),
        '  if (!sPreferences.get() || sPreferences->GetInteger(versionKey,0)!=1 ||',
        '      !sPreferences->GetStr1()->empty() || !sPreferences->GetStr2()->empty()) {',
        '    std::fprintf(stderr,"L23 default preference state failed\\n");',isolatedEnd(70),'  }',
        '  std::fprintf(stderr,"L23 memory preferences initialized\\n");',
        '}', '}',
        from(3938,3941),
        '  char cwd[MAX_PATH]{};',
        '  const auto n=GetCurrentDirectoryA(MAX_PATH,cwd);',
        '  if (!n || n>=MAX_PATH || preferenceFileName.view()!=std::string(cwd)+"\\\\empty.prefs") {',
        '    std::fprintf(stderr,"L23 persistent preferences refused\\n");',isolatedEnd(71),'  }',
        '  L23_UseMemoryProfile();',
        from(4021,4041),
        '  std::fprintf(stderr,"L23 preference save refused\\n");',isolatedEnd(72),
        from(4042))
    case 'CPrefetchSet.cpp':
      return compose(from(1,2),'#include <cstdio>','#include <cstring>',from(3,102),
        '      const auto before=nextHandles.size();',from(103,113),
        '      if (prefetchKind && !std::strcmp(prefetchKind,"d3d_textures")) {',
        '        std::fprintf(stderr,"L23 d3d prefetch resolved handles %zu\\n",',
        '          static_cast<size_t>(nextHandles.size()-before));',
        '      }',from(114))
    case 'RD3DTextureResource.cpp':
      return compose(from(1,7),from(13,13),'#include <cstdio>','#include <cstdlib>',
        '#include "scfa/gal/Texture.hpp"',from(16,105),
        '    std::fprintf(stderr,"L23 unsupported graphics device request\\n");',
        isolatedEnd(73),from(129))
    case 'ContextInterfaces.cpp':
      return compose(header,'#include "scfa/gal/TextureContext.h"','#include <cstring>',
        'namespace scfa::gal {',from(192,280),from(296,311),from(768,788),'}')
    case 'StartupClientHelpers.cpp':
      return compose(header,'#include <cstdio>','#include <mutex>',
        '#include "moho/lua/CScrLuaInitForm.h"','#include "moho/misc/StartupHelpers.h"',
        '#include "moho/lua/CScrLuaBinder.h"','#include "moho/lua/CScrLuaObjectFactory.h"',
        '#include "lua/LuaObject.h"',from(89,89),'namespace {',from(348,348),from(351,351),
        from(374,379),'}',from(877,936),
        '  std::fprintf(stderr,"L23 GetPreference lookup completed\\n");',from(937,943),
        'namespace {', '  const auto* const l23Getter=moho::func_GetPreference_LuaFuncDef();','}')
    default: return source
  }
}
