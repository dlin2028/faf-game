#include <string_view>
#include "lua/LuaTableIterator.h"
#include "moho/serialization/CPrefetchSet.h"

namespace LuaPlus {
class HeadlessResources : public LuaTableIterator {
    void skipTextures() {
        while (!m_isDone && GetKey().IsString() && GetValue().IsTable()) {
            const std::string_view kind = GetKey().GetString();
            if (kind != "d3d_textures" && kind != "batch_textures") break;
            if (moho::RES_FindPrefetchType(kind.data())) break;
            LuaTableIterator::Next();
        }
    }
public:
    HeadlessResources(LuaObject* table, int reset) : LuaTableIterator(table, reset) {
        skipTextures();
    }
    void Next() {
        LuaTableIterator::Next();
        skipTextures();
    }
};
}

// Only the prefetch reader skips groups that require an absent renderer.
#define LuaTableIterator HeadlessResources
#include "moho/serialization/CPrefetchSet.cpp"
#undef LuaTableIterator
