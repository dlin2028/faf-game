# Fourteen · URL0001 pickup

## Reproduce

Use T602 Fourteen, seed 4165, pinned headless x64, focus -1 and the untouched 138091-byte reference recording with SHA-256 `6e0e77cbafd8f5b063361c6b22ecf1cdb496fec6e6e3565c544cad17861893a4`. Keep the T602 disk, registration, sync, lane, check and state outputs. Compare ordinary runs before adding one isolated script hook after the base mounts, with a fresh private profile for each read.

Sample decimal entity 6291456 at the first tracked splat and movement-contact callback each tick. The trigger can be another unit. In passage.tsv the splat frequently sees the preceding pose. Use the later contact sample to check the trajectory. At 12250 the reference trigger is 12583195 and the Player trigger is 6291456. The reference produces no contact for this rider. For a short laboratory case, see the separate T612 approach with rider 8 at its script tick 91.

## Cause

The reference starts the beam at Lua tick 12245. Army 7 URA0104 (6291701), seat 42, collects URL0001. At 12250 cargo is empty, the walk (241) reaches 17.546743392944336 and the loading fold (239) reaches phase 3. The moving flag is already false. The walker uses absolute speed / 1.7 × 10, floored at 0.25 during turning. The rate is 1.4500000476837158. At 12249 the forward projection is negative but the clock advances. At 12251 the walk animator is absent. Fold reaches phase 15 at 12254 and holds through stop and attachment at 12255. Cargo changes from zero to one at Attachpoint_Lrg_01. Fold resumes at phase 18 at 12256.

The right footprint follows 0/3/12/16/23. At 12250 the first unequal ancestor is 3. Fold also differs at 12 and 16. Reference slot 23 has no fold channel. Changing 23 alone leaves the crossing. See counterfactual.tsv and the T612 channel measurements.

The enabled watch fires once below owner-local Y 0.1 (3dcccccd) with the notified bit clear. At or above 0.1 that bit clears. At 12249 both give 0.12085606902837753. At 12250 reference gives 0.19490478932857513 and Player 0.008699747733771801. Only Player queries the tread at foot cell [109,31], type 6, and creates a four-second 0.5 × 0.5 mark on slot 0. The terrain height 36.8203125 is a separate recheck. Ordinary additions differ by one at 12250 and removals by one at 12290. No decal handle was exposed. Ordinary states, checks, ordered sync and results agree. See ../cross/fourteen/lane-observations.json.

## Reading the tables

Hex fields are signed binary32 bits in big-endian display order. A dash marks absence. Use body XYZ plus velocity. Normalize body WXYZ with a reciprocal square root, rounding each multiply, left-to-right sum, square root and reciprocal to binary32. Apply scaled rest, walk then fold using the V2 evaluator. Missing tracks contribute no delta. Scale delta translations by 3e23d70a. The weapon exclusion at 19 lies off both paths. The observed contributions support the effective masks. No runtime mask was read directly.

For collision, subtract raw body XYZ and rotate by the conjugate of raw body WXYZ. The calculated Player result matches the callback XYZ. Measured fields are body WXYZ (reordered from XYZW), slot XYZ and forward. Bone WXYZ, local stages and owner-relative positions are computed. Reference fold times are measured independently in pickup.tsv. Projecting both providers with those times reproduces 972/972 components in stages.tsv (12246–12254) and 648/648 in attachment.tsv (12255–12260), covering both legs. This interval includes the hold. projection.tsv preserves an earlier root-anchored estimate superseded by stages.tsv.

## Independent checks

Compare the verification JSON stream digests with ../cross/fourteen/refSelf.json and refOnPlayer.json. verification.tsv gives first unequal beats. The full-call probes are usable through contact only. Each first differs from its own ordinary state at 12287, scheduled check at 12300, lane at 12306 and sync at 12415. Each reports 105 mismatches. Tick-counts include later diagnostic observations explicitly marked outside the state prefix.

Both narrower motion probes preserve all five full streams byte for byte. Their numeric ID comparison could not select a dedicated owner branch because IDs are text. The periodic samples still read the correct rider directly and preserve the actual trigger ID. The first timing observer had the same limitation, retained in timing-miss-verification.json. The corrected reference timing observer compares text IDs. In pickup.tsv low and high denote sampling at another entity's contact with a numerically lower or higher ID. The actor, seat, count and clock data come from this corrected read. Both timing reads also match their ordinary reference across all five complete streams. Only the corrected timing read supplies the carrier and animation callbacks. The recording and other raw captures remain private. The file ledger covers the screened files only.
