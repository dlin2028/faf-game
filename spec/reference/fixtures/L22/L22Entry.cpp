#include "headless/HeadlessMain.h"
#include "L22Profile.h"
#include <array>
#include <cstdio>
#include <cstring>
#include <vector>
#include <windows.h>
#include <bcrypt.h>

namespace {
  int reject(const char* stage) {
    std::fprintf(stderr,"L22 refusal %s\n",stage);
    return 64;
  }

  bool localRoot(const std::string& path) {
    if (path.size()<4 || path.size()>200 || path[1]!=':' || path[2]!='\\') return false;
    if (GetDriveTypeA(path.substr(0,3).c_str())!=DRIVE_FIXED) return false;
    for (size_t i=3;i<path.size();++i) {
      const auto c=path[i];
      if (!(c>='A'&&c<='Z') && !(c>='a'&&c<='z') && !(c>='0'&&c<='9') &&
          c!='_' && c!='.' && c!='-' && c!='\\') return false;
    }
    for (size_t i=3;i<=path.size();++i) {
      if (i!=path.size() && path[i]!='\\') continue;
      const auto attr=GetFileAttributesA(path.substr(0,i).c_str());
      if (attr==INVALID_FILE_ATTRIBUTES || !(attr&FILE_ATTRIBUTE_DIRECTORY) || (attr&FILE_ATTRIBUTE_REPARSE_POINT)) return false;
    }
    return true;
  }

  bool digest(std::vector<unsigned char>& data,const char* expected) {
    BCRYPT_ALG_HANDLE alg{};
    if (BCryptOpenAlgorithmProvider(&alg,BCRYPT_SHA256_ALGORITHM,nullptr,0)<0) return false;
    std::array<unsigned char,32> sum{};
    const auto status=BCryptHash(alg,nullptr,0,data.data(),static_cast<ULONG>(data.size()),sum.data(),32);
    BCryptCloseAlgorithmProvider(alg,0);
    if (status<0) return false;
    constexpr char digits[]="0123456789abcdef";
    for (size_t i=0;i<sum.size();++i)
      if (digits[sum[i]>>4]!=expected[2*i] || digits[sum[i]&15]!=expected[2*i+1]) return false;
    return true;
  }

  struct PinnedInput {
    HANDLE handle=INVALID_HANDLE_VALUE;
    std::vector<unsigned char> bytes{};
    ~PinnedInput() { if (handle!=INVALID_HANDLE_VALUE) CloseHandle(handle); }

    bool read(const std::string& path,bool recording) {
      handle=CreateFileA(path.c_str(),GENERIC_READ,FILE_SHARE_READ,nullptr,OPEN_EXISTING,
        FILE_FLAG_OPEN_REPARSE_POINT|FILE_FLAG_SEQUENTIAL_SCAN,nullptr);
      if (handle==INVALID_HANDLE_VALUE || GetFileType(handle)!=FILE_TYPE_DISK) return false;
      BY_HANDLE_FILE_INFORMATION info{};
      if (!GetFileInformationByHandle(handle,&info) || info.nNumberOfLinks!=1 || info.nFileSizeHigh!=0 ||
          (info.dwFileAttributes&(FILE_ATTRIBUTE_REPARSE_POINT|FILE_ATTRIBUTE_DIRECTORY)) ||
          (recording ? info.nFileSizeLow!=6553 : (info.nFileSizeLow==0 || info.nFileSizeLow>65536))) return false;
      char actual[300]{};
      const DWORD len=GetFinalPathNameByHandleA(handle,actual,sizeof(actual),FILE_NAME_NORMALIZED|VOLUME_NAME_DOS);
      if (!len || len>=sizeof(actual) || _stricmp(actual,("\\\\?\\"+path).c_str())) return false;
      bytes.resize(info.nFileSizeLow);
      DWORD received=0;
      return ReadFile(handle,bytes.data(),info.nFileSizeLow,&received,nullptr) && received==info.nFileSizeLow &&
        digest(bytes,recording?l22::recordingHash:l22::recipeHash);
    }
  };

  unsigned int word(const unsigned char* p) {
    unsigned int v=0;
    std::memcpy(&v,p,4);
    return v;
  }

  bool profile(const std::vector<unsigned char>& data) {
    constexpr std::array<size_t,12> offsets{2029,2429,2802,3175,3548,3921,4434,4807,5180,5553,5926,6299};
    const auto* p=data.data();
    const auto n=l22::producer.size();
    if (data.size()!=6553 || std::memcmp(p,l22::producer.data(),n) ||
        std::memcmp(p+n,"\0\r\n\0Replay v1.9\r\n",17) || data[1295]!=4) return false;
    size_t checks=0;
    unsigned frames=0,steps=0,resumes=0,info=0,move=0,callback=0;
    for(size_t i=2025;i<data.size();){
      if (i+3>data.size()) return false;
      const size_t size=p[i+1]+256u*p[i+2];
      if (size<3 || size>data.size()-i || (!frames&&p[i]!=1)) return false;
      switch(p[i]){
      case 0:
        if (size!=7 || word(p+i+3)!=1) return false;
        ++steps;
        break;
      case 1:
        if (frames || size!=4 || p[i+3]!=0) return false;
        break;
      case 3:
        if (size!=23 || checks>=offsets.size() || offsets[checks]!=i || steps!=checks*50 || word(p+i+19)!=steps) return false;
        ++checks;
        break;
      case 5: if (size!=3 || ++resumes!=1) return false; break;
      case 11: if (++info!=1) return false; break;
      case 12: if (i!=3979 || steps!=255 || ++move!=1) return false; break;
      case 22: if (i!=4329 || steps!=294 || ++callback!=1) return false; break;
      default: return false;
      }
      i+=size;
      ++frames;
    }
    return steps==583 && frames==600 && checks==offsets.size() && move==1 && callback==1 && info==1 &&
      resumes==1 && data[6546]==0 && data[6547]==7 && data[6548]==0 && word(p+6549)==1;
  }
}

int main(int argc,char** argv) {
  SetErrorMode(SEM_FAILCRITICALERRORS|SEM_NOGPFAULTERRORBOX|SEM_NOOPENFILEERRORBOX);
  char cwd[MAX_PATH]{};
  const auto len=GetCurrentDirectoryA(MAX_PATH,cwd);
  if (!len || len>=MAX_PATH || !localRoot(cwd)) return reject("root");
  const std::string base=std::string(cwd)+"\\";
  const std::string input=base+"input.scfareplay", init=base+"stock.lua";
  const std::vector<std::string> args{
    "--replay",input,"--focus","-1","--timeout","2",
    "--disk-trace",base+"access.txt","--blueprint-order",base+"registry.txt",
    "--state-digests",base+"states.txt","--digests",base+"checks.txt",
    "--sync-dump",base+"sync.bin","--lane-sizes",base+"lanes.csv",
    "/init",init,"/prefs",base+"empty.prefs","/log",base+"reader.log",
    "/nosound","/nosteam","/notelemetry","/nobugreport"
  };
  if (argc!=static_cast<int>(args.size()+1)) return reject("arguments");
  for (size_t i=0;i<args.size();++i) if (args[i]!=argv[i+1]) return reject("arguments");
  for (const char* leaf:{"access.txt","registry.txt","states.txt","checks.txt","sync.bin","lanes.csv","empty.prefs","reader.log"}) {
    if (GetFileAttributesA((base+leaf).c_str())!=INVALID_FILE_ATTRIBUTES || GetLastError()!=ERROR_FILE_NOT_FOUND)
      return reject("output");
  }
  PinnedInput recording,recipe;
  if (!recording.read(input,true)) return reject("recording");
  if (!profile(recording.bytes)) return reject("format");
  if (!recipe.read(init,false)) return reject("recipe");
  l22::input=input;
  l22::authenticated={reinterpret_cast<const char*>(recording.bytes.data()),recording.bytes.size()};
  l22::stage=l22::Stage::accepted;
  std::fprintf(stderr,"L22 verified local recording and stock recipe\n");
  return HEADLESS_Main(argc,argv);
}
