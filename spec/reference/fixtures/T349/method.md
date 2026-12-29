# T349 | Active movement and collision watches

Use T347 drivers, pins, pair manifests and field geometry. The reference is the original FAF 3840 mount order with the probe field first and seed 9821. The candidate recordings use crossing90 on installed sim-90 manifest 076d9bb9af6f88573ce1ebe215ee3f794887d0e31209f86e551a97f48054d2b1. The candidate loads the same field first, retained packages, then generated content. Reader SHA256 is 4ebbb405e1c32620750c0232ffe64d7100700dd9b857c118b1878508d8980284. Treat the ordinary and measured cases as capped local diagnostics.

The nine provider files in loads.tsv were read in the corresponding reference and candidate probes. All eight watcher files are identical on sim-90, draft40 and the generated sim-91 tree. XEL0209 differs by file on sim-90 but all five route transforms are unchanged. The sim-91 manifest hash is 52b836ec532a0fb1d27e9efe809c751ef845100155155521d87d44c70d18537e. All nine individual files were checked against draft40, whose layer manifest is d128c248dc15b7cf4a266c35d635320288e4c674eda31f93a47bef3cc5941188. Equivalence here is limited to these inputs. The state comparisons below use crossing90.

## Corrections supported by the observations

The four watcher routes have 56 slots with equal rest transforms. Eight channels agree. URL0402 38 through 43 have no walk channel on either arm. Keep those six absent. Replace 40 different existing bindings and add XSL0401 slots 27 and 28 at their generated names. Keep all unaffected slots and controllers. Supply only the 42 entries in inputs.tsv using values.tsv. The channels table contains the full routes and distinct track indices. Match by slot and actual binding name. Never use a source track index as the destination index.

- XSL0202 uses 421 at 3, 4, 8, 9, 10, 11, 15, 16.
- UAL0401 uses 95 at 1, 3, 4, 10, 11, 14, 19, 24.
- URL0402 uses 263 at 4 through 9, 13 through 18, 20 through 25.
- XSL0401 uses 437 at 9, 10, 13, 14, 19, 20, 27, 28.
- XEL0209 uses the four measured static replacements in anchors.tsv with 3 and 4 under 0, 11 under 3 and 12 under 4. Preserve Lug3, Lug4, Dust02 and Dust01. No active clip was read for this actor. The route using each provider's own rest predicts all 1,470 observed point and forward rows. The other three shore actors already agree. The steep shore case remains on land.

All word fields are binary32 in signed XYZ and WXYZ order. A singleton column repeats for all frames. Expand values and verify SHA256 over little-endian keys. All 42 rows round-trip. Apply V2 interpolation, then join with inverse model rest, scale delta XYZ by scaleBits and join with scaled rest. Do this before the live foot controllers. Parent -1 is the current body. The measured local after controls can differ from the direct motion input, including at rest. Parent order and signed binding values matter.

## Timing and controls

At script t+1 the observer sees completed state t. In phase.tsv calculate phase with round32(seconds times round32((frames minus one) divided by clip seconds)). Signed phase step is the rounded shortest change from the prior phase, starting from zero. Use period frames minus one. This is an observed phase displacement, not a replacement clock. In particular URL0402 at 15 has a positive displayed rate 406ccccd and negative step bf8e1800 to phase 4304e3d0. The first seven steps go backward. It also moves backward at state 253 during settling. The four active sample intervals are 16–234, 16–242, 16–255 and 16–240. No zero step was seen within them.

Keyframe prefixes of the T347 probes were cut at 17 advances on flat and 259 on flat and slope. They preserve native records and existing owner warnings. Prefix SHA256 values are 7adff7f7d199792263e8148dc377c27e52d41f2be508fc2c9229bb113cf20e6b, c121b6cb50d81138a58105619129738179b0977bfcfbdad804c18ed76c1b30ee and e32709eeff5c4fa80b08eab2b46176411babdc39f23bf6035b5bac2487079552 respectively. The original reader and candidate agree through the cutoffs. Ignore EOF settling.

The flat and slope clocks, stages and controllers tables record current and previous local transforms at selected instants including onset, travel, turn and stop. Every composed world XYZ and forward matches the paired script sample. The world rotation is composed from measured local rotations. A current active mask consists entirely of enabled bits. A previous pose has a script clock but its independent mask is unobserved. Each changed-slot list compares the motion evaluator with the native post-control local. The isolated intermediate manipulator parameters are unobserved. On the first XSL0202 activation the motion first differs at slot 3, then the reference controller changes 3 and 10. The resulting slot 15 world XYZ WXYZ is 4230a316 417fe0e2 4220aa11 3dd32bbb bc3b1a88 bf7caf97 3dfa8138.

## Contact sampling

Use the observed world point from script t+1. Subtract the owner XYZ from script t with binary32 rounding. Rotate with the conjugate of the owner WXYZ from script t. All 900 contacts reproduce exactly in both arms. Using the owner from t+1 instead matches none. The active interval is the observed walk clock interval in these cases. Start armed on activation even if rest was already below threshold. Emit when armed and local Y is strictly less than 3dcccccd, then rearm at or above that threshold. Suppress contacts on exit to inactive.

Process subjects in driver order. Simultaneous UAL0401 contacts use 24 then 19. URL0402 observed combinations are consistent with 40, 39, 38, 41, 42, 43. Pairs never simultaneous leave their relative order open. These rules against the observed positions reproduce every ordered callback, selector, tick and coordinate in contacts.tsv. See thresholds.tsv for the first active and settling samples. At tick 15 XSL0202 emits Left_Exhaust Y bbf8f000 on the reference, Right_Exhaust Y 3d03ae00 on sim-90. The first script point discrepancy is tick 16.

Expect 227 contacts on flat and 222 on slope versus 226 and 225. Require zero residual point and callback differences. Check ordinary and probe replays separately. Sim-90 already matched the 301 states, seven checks and 301 views per case, 4,413 ordered entries per watch run and 3,819 per shore run. These are measured behavioral mismatches with no demonstrated state divergence.

## Sim-91 follow-up

The three independent probe replays in probe91.tsv use the exact pinned T347 recordings, the crossing90 reader, clean profiles and unchanged field mounts followed by sim-91 packages and content. All measured events agree with the corresponding sim-90 probe, including the known discrepancies against the original. The 20,275 flat, 20,271 slope and 10,653 shore markers include the different contact counts. All states, checks, views and ordered entries through 300 still agree. This follow-up is probe-only. Verify both members when integrating changes.
