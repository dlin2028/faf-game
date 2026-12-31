# T522 · Two positive reference desktop loads

Both successful diagnostic replays used the unchanged T518 b05 32-bit host recording, original SCMP_012, nine retained packages and eleven original archives. The D08/T93 x64 access observer ran in hidden, muted, isolated profiles. See [diagnostic.json](diagnostic.json) for the observer, recording, archive and mount receipt SHA-256 identities and diagnostic scope. These captures supplement the unmodified T518 controls.

| Seat | Run | Trigger | Successful archive operations |
| --- | --- | --- | --- |
| 1 | r02 | Ordinary replay | Scorch 004 in env.scd, one stat and one map |
| 2 | r03 | Ordinary replay, then directed UEF lookup after score | Same scorch operations, plus common 03 in textures.scd, two stats and one map |

The sim-108 b05 Player preflight reported the missing scorch after destruction and before the first outcome. The diagnostic recorded destruction, both sides' defeat (army 2), victory (army 1), both game ends and the score in each replay. Both exited normally with code 0 and seven warnings through replay completion. Access trace ordering cannot establish the exact frame of the scorch mapping.

The m02 Player guest previously failed the automatic lobby's UEF and short lookups for choice 03. In r03, with the launcher explicitly disabled, a post-score diagnostic requested the same choice in the active UEF skin. Both short and UEF-specific metadata checks returned false. The UI resolver selected the shared path. A diagnostic bitmap requested that result and the archive mapping succeeded. Two additional circular layout dependency warnings occurred during the directed test. This establishes a positive read only. Ordinary selection, final rendering and all other variants remain outside this measurement.

[Measurements](measurements.tsv) give exact names and provider operations. [Texture headers](textures-extra.tsv) describe two color DDS loads with interpolated alpha. Preserve opacity through complete mip chains. GPU request sizes and pixel values were unmeasured. Keep the absent short and UEF names absent. There are no promotions. [Captures](captures.tsv) follows D11 with seat numbers local to T522. Counts include all successful original archive DDS operations. Delta rows are restricted to the two requests. The digest in diagnostic.json covers compact JSON pairs of basename and LF text in captures, measurements, textures-extra, textures-promotions order.

## Excluded attempts

- r01 stopped early when the guard detected a second desktop process. The log and access evidence indicate a replay keyframe preparer, though its identity was not recorded at the guard event. Subsequent controls verified the exact helper, parent, recording and arguments.
- u01 was an isolation failure. A standalone UI start invoked the built-in launcher and logged a version-update result. The guard detected an unexpected TCP endpoint and stopped the process. The endpoint state, source of the result and whether data crossed the network remain unknown. No account login or update installation was performed. The standalone start was not repeated.

In each excluded run the watchdog requested closure then forcibly ended the owned observer. Neither run contributes a positive result. No new game or Player installation change was made.
