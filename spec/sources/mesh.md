# Switchyard runner geometry

I wrote the Python standard library generator `tools/mesh.py` and designed the hull, cabin, and four wheel profiles in it. Running `python3 tools/mesh.py` produces `lua/runner.scm`. The local audit script `verify_mesh.py` inspects the generated file and checks repeatability.

| Source | Interface fact |
| --- | --- |
| `faf-game/spec/arena.md` | The mobile unit `sy_runner` uses original geometry. |
| `scfa-re/src/moho/resource/SScmFile.h` | Header fields, names at byte 64, vertex records, and index width. |
| `scfa-re/src/moho/resource/RScmResource.cpp` | Vertex positions determine bounds. The headless loader retains names and bone records. |
| `scfa-re/src/moho/animation/CAniSkel.cpp` | Bone record layout and quaternion order. |
| `scfa-re/src/editor/tools/EdScm.cpp` | Version, section labels, alignment, name offsets, and metadata length. |
| `scfa-re/src/editor/tools/EdScm.h` | Root parent index and identity rotation. |

No external asset or engine implementation is part of the generator or mesh.
