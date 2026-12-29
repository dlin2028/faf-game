# T315 | Waterline and sinking control

Use T305 Actor Lab, flat variant, match seed 9821. No altered field.
The dry starts are at Z 32. The test position (112,192) is in the
submerged strip with Y=12 surface and Y=4 floor before terrain type
offset. Test a land URL0107 in water, and a UES0202 naval unit.
Use a fresh job for each. Keep the same command inputs, map, seed and
actor in the ordinary and diagnostic versions of an individual test.

At script tick 5 create the army 1 actor at the water surface, identity
orientation and hold fire. At 10 issue a kill to invoke the native
death handling. No target, weapon or forced animation. Mark creation,
actual layer and position, kill, the first script observation of removal
when present, and the end at cap minus one. Use caps 160 for the bot
and 415 for the ship. Keep survival past the cap distinguishable
from removal. Report the outcome rather than assuming a wreck.

## Observations

Collect poses in the diagnostic run while preserving function return
values and order. Mark DIFF, script tick, event and fields separated
by pipes. Observe the numeric position reads on this actor. Record
the returned XYZ before another native query can modify a temporary.
For each, read body XYZ and WXYZ, clock seconds, rate and duration
if available, and world XYZ with positive Z direction along the
parent chain from root to selector using V2.2 controls.tsv. The
caller sees an array in Lua XYZW order. Reorder only for reporting.

Observe the two random utility helpers with no additional draws.
Number the returned helper values, keeping actor offset triples,
effect choices and waits in observed order when available. A helper
call count is not a count of every random draw in the engine.
Capture sinking projectile creation, start of floor observation and
wreck creation when reached. Keep the two boundary checks distinct.
For waterline effects compute surface Y minus sampled Y. A negative
depth selects the above-water case and zero belongs to the submerged
case. For complete naval deaths check slot 0 world Y minus binary32
0.2 against floor Y including terrain offset. Equality counts as
bottom contact. Distinguish scheduled script tick from completed state.

Require a matching native writer and reader for each pair member.
Compare ordinary and diagnostic events common to both, states,
scheduled checks, army 0 views and ordered entries through the cap.
Report missed observations or changed behavior separately. Keep raw
recordings, logs and game inputs private.

## Water entry by transport

Direct placement of URL0107 below the waterline selected Seabed and
did not exercise the random surface reader. Retire that input as a
setup check. Use the same ship input without modification. For the
land unit test a URA0104 transport crash carrying URL0107. Start at
tick 5 on dry ground at Z 108 and 112 respectively. Load at 10,
order the transport to (112,12,204) at 100, then kill the carrier
at 250. Confirm the recorded cargo count and position actually
place a loaded transport over water before claiming coverage.
Observe the passenger's native layer and numeric calls through
impact and removal. Use cap 430. Observe random helpers only from
the carrier kill until passenger removal. This window includes the
carrier explosion and other army activity. Attribute a specific
selector only when the following numeric read has the same slot.

## Run the four cases

Use `plan --family sink` or the screened/jobs from
T315 to reuse the checked scenario digests. Supply the T315 root as
the reference work directory. Follow the standard README for a
fresh output directory and manifest digest. From the project root
an installed sim-89 comparison takes this form.

    $w = 'C:/lab/screen'
    $pin = '3e9605f6be3bc74a934a5882b8721b1c219c3c7091702c38d42e1660618f9731'
    node tools/differential/main.mjs run --cases "$w/screened/jobs" --work $w --bin .tools-build/src --kit out/sim-89 --pin $pin --out C:/lab/sink89

Use the existing --layer and --digest arguments for an overlay.
The scenario inputs are sink-drop-a, sink-drop-p, sink-ship-a,
sink-ship-p. The earlier direct placement is a private setup check.
Only these four jobs enter the comparison.
