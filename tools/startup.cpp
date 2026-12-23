#include <filesystem>
#include "highplain.h"
#include <mutex>
#include "lua/LuaObject.h"
#include "moho/lua/CScrLuaBinder.h"
#include "moho/lua/CScrLuaObjectFactory.h"
#include "moho/misc/FileWaitHandleSet.h"
#include "moho/misc/StartupHelpers.h"
#include "moho/sim/CWldSessionLoaderImpl.h"

namespace {
int readPreference(lua_State* stack) {
    const char* key = lua_tostring(stack, 1);
    if (key && moho::USER_GetPreferences()) {
        auto* session = stack->stateUserData;
        std::lock_guard lock(moho::USER_PreferencesLock());
        auto value = moho::USER_GetPreferences()->LookupKey(fa::string(key));
        if (!value.IsNil()) {
            moho::SCR_Copy(value, session).PushStack(session);
            return 1;
        }
    }
    lua_settop(stack, 2);
    return 1;
}

moho::CScrLuaBinder preference(moho::SCR_UserLuaInitSet(), "GetPreference",
    readPreference, nullptr, "<global>", "Read a preference or return the optional default");

int localizedVoice(lua_State* stack) {
    const char* language = lua_tostring(stack, 1);
    moho::SDiskFileInfo info;
    lua_pushboolean(stack, language &&
        moho::FILE_GetFileInfo((std::string("/sounds/voice/") + language).c_str(), &info, false));
    return 1;
}

moho::CScrLuaBinder localized(moho::SCR_UserLuaInitSet(), "HasLocalizedVO",
    localizedVoice, nullptr, "<global>", "Check the mounted voice directory for this language");

// A session without an audio manager has no voice engine to reconfigure.
moho::CScrLuaBinder audioLanguage(moho::SCR_UserLuaInitSet(), "AudioSetLanguage",
    [](lua_State*) { return 0; }, nullptr, "<global>", "Select voice language if audio is active");

void mountMap(const std::filesystem::path& path) {
    namespace fs = std::filesystem;
    const auto root = fs::canonical(path);
    const std::string name = root.filename().string();
    if (name.empty() || name.find_first_of("\\:") != std::string::npos || !fs::is_directory(root))
        throw std::runtime_error("expected a named map directory");
    const auto mount = "/maps/" + name;
    moho::SDiskFileInfo info;
    if (moho::FILE_GetFileInfo(mount.c_str(), &info, false))
        throw std::runtime_error(mount + " already exists");
    bool scenario = false;
    for (const auto& entry : fs::recursive_directory_iterator(root)) {
        if (entry.is_symlink()) throw std::runtime_error("symlinks are not supported in a map");
        if (entry.is_regular_file() && entry.path().filename().string().ends_with("_scenario.lua")) {
            if (scenario || entry.path().parent_path() != root)
                throw std::runtime_error("select a single map directory");
            scenario = true;
        }
        const auto child = mount + "/" + entry.path().lexically_relative(root).generic_string();
        if (moho::FILE_GetFileInfo(child.c_str(), &info, false))
            throw std::runtime_error(child + " already exists");
    }
    if (!scenario) throw std::runtime_error("map has no *_scenario.lua file");
    if (!moho::DISK_MountDirectoryNow(root, mount.c_str()))
        throw std::runtime_error("cannot mount " + root.string());
    highplain::mounted = name == "highplain";
    std::fprintf(stdout, "Mounted map %s at %s\n", root.c_str(), mount.c_str());
}
}

namespace moho {
void yardStartup(const fa::string& prefs) {
    USER_LoadPreferences(prefs);
    // SessionInit consumes the rules' native __active_mods export.
    WLD_SetSessionKeepsBlueprints(true);
    if (!CFG_GetArgOption("--extra-map", 0, nullptr)) return;
    fa::vector<fa::string> args;
    try {
        if (!CFG_GetArgOption("--extra-map", 1, &args) || args.empty())
            throw std::runtime_error("missing directory");
        mountMap(args[0].c_str());
    } catch (const std::exception& error) {
        std::fprintf(stderr, "--extra-map: %s\n", error.what());
        std::_Exit(4);
    }
}
}

// The native entry point loads preferences after VFS setup, before live or replay launch.
#define USER_LoadPreferences yardStartup
#include "headless/HeadlessMain.cpp"
#undef USER_LoadPreferences
