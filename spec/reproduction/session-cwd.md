# Keep the working directory outside the verified tree

The first hidden finish control used the installation's bin directory as its working directory. The client accepted the order, saved the recording and exited with code 0. The post-use check rejected `bin/.new`, a 21,857-byte regular file. The engine also created the directory `bin/replay_keyframes`. Both are outside the handoff's file list. No file exception is added. The initial launcher result is a failure and the original directory remains separate.

For all four launch modes in [the desktop specification](bootstrap.md), supply the original, fully qualified binary path and use the session itself as the working directory. Use only absolute physical paths to bootstrap, replay and private outputs. Check native diagnostics, recording identity and the entire installed file set again after exit. The optional diagnostic log remains the only permitted additional file. Test the working directory for play, train, finish, watch and inspect. Recheck the original recording separately using a fresh authenticated copy with the same manifest. Keep the original process result and its failed post-use check independent of the recording's validity.

## Empty directory after use

The second control accepted the order and exited normally. The session now contained `.new`. Verification failed separately on the empty `bin/replay_keyframes` directory. Both controls created this same directory beside the executable, even with different working directories. In the pinned engine, `src/moho/sim/ReplayTimeline.cpp` functions `KeyframeRoot` and `RemoveLeftoverKeyframes` explain the directory creation, write probe and cleanup at startup and exit.

Allow this one ordinary empty directory in a used tree only. Require the exact relative path, case, ordinary directory type and an empty enumeration including hidden entries. Reject an entry posing as a file, a link, a junction, any child, all other extra directories and all additional files other than the diagnostic log. Keep rejecting it in a new installation. Never remove or truncate unexpected files. Check both earlier folders. The first must still fail because of its stray file. Keep the second failed result and record the subsequent recheck separately. Require a new run and recording before awarding a launch pass.

## Private Windows folders

The first three finish attempts still logged a failed lookup of the local application folder. Two of the later profiles used local and roaming folders alongside their private user profile. The native preferences writer attempted a move from a temporary file with no destination. Test the standard layout before assuming preferences will persist.

Construct `profile/AppData/Local`, `profile/AppData/Roaming` and `profile/Documents` inside each new session before spawning the child. Set the child’s `USERPROFILE` to that profile, `LOCALAPPDATA` and `APPDATA` to its Local and Roaming directories respectively. Leave the per-session cache, temporary folder, shader and vault paths in place. Keep a new random basename for `/prefs`. Never read a real profile to initialize this one. Leave all parent settings alone. Require every enabled child folder to exist at launch. Compare startup warnings and private output placement across both arrangements and keep results for both. A valid recording alone cannot certify preference storage.
