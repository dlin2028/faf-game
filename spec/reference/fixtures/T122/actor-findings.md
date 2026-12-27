# T122. Ship combat on the four diagnostic installations

Both [land and air hold trials](actor-comparison.tsv) agreed on the
live states, checks and army-zero packets on all four installations.
The position and direction observations still distinguished a named
joint from a numbered spare. The clean action sequence agreed in
every case.

For automatic fire at UEL0202, the live history followed slot 32.
The cannon-only combination C matched S. The anti-air-only combination
H matched B. The two groups first differed at state 21 and remained
unequal through 220. All four later checks differed, starting at 50.
C and S each had 40 projectile births beyond hold with later updates.
B and H each had one. No land target lost health.

Both automatic UEA0107 predictions failed. C followed B and H followed
S through state 73 and check 50. Each pair then differed on states 74
through 80 and 114 through 220. That is 64 unequal states in the first
171 and all 50 held states. The state digests agreed again at beat 100
while the scheduled check at that beat differed. Checks 150 and 200
also differed. Changing slot 38 with either setting of slot 32 changed
every state from 11 through 220 and all checks from 50 onward.

The aircraft entered Water at sample 71. Only H and S logged four
ship-attributed damage callbacks that tick and a drop from 500 to 480
at sample 72. B and C stayed at 500. The air trials also exercised
the main gun. The first missing left cannon emitter on B and H followed
sample 74. All four automatic air trials retained the missing
`Torpedo_L` emitter after sample 82. Neither target health nor the
first changed state alone identifies the complete history.

## What ran

The [short trials](actor-runs.tsv) used FAF 3840 on the generated
sim-33 background. The [method](method.md) fixes B, C, H and S.
The T113 [input rows](../T113/inputs.tsv) named by `base` fix the
scenario and script bytes. The mount file changed only the absolute
provider root. The old odd and even T113 runs supply B and T history
references. T also changes two aircraft. The archived S automatic
trials are [T116 runs 13 and 15](../T116/runs.tsv). No archived S
hold trial was available. All eight fresh B and S attacks matched
their assigned historical states, checks, events, actions and live
reader packets before the C and H trials.

The 24-run plan had SHA-256
`6340dbbbc2bfbc44e8d0569edfdf6fe8ba6f8978f704d6d85b584370d2b7cf93`
before the first launch. The runner checked all 6,500 installed files
and the manifest before and after each process. It copied only that
role's pinned executable and tool package to the new working tree.
The original T113 [launch rejection](../T113/restart.md) left an
adjacent diagnostic log among the source tools. The first inventory
check rejected it. A second check pinned that exact old output separately.
No new role received it as input.

Each installation ran Relay and the clock before combat. The [role
receipts](actor-roles.tsv) keep the two focus-zero control roles
separate. Each clock role produced 33 rows. Both waits of four ticks
took three ticks. Every startup failed the strict check with the same
profile warning and five-line stack as its same-role Relay control.
This exception covers startup alone. All 88 readers registered the
same 5,334 identifiers in order. Each attack reader traced one positive
read of the ship's level-zero model. The server had no file trace.

All 112 processes exited zero. Each attack stopped at beat 220. Relay
and the clock stopped at 32. The inspector retained both shared human
ownership diagnostics on each non-Relay recording. The one command
source was zero. The [reports](actor-reports.tsv) account for all 88
scheduled values without omission or excess. Of these, 59 arrived
inside the later window.
Delivery positions differed on 58 reports against their T113 references.
The runner checked the recording digest on both sides of every playback.

## How to check the result

The [state rows](actor-states.tsv) list the four server digests at
each beat of each `base`. The [stream comparisons](actor-comparison.tsv)
count states, computed checks, army-zero packet frames and ordered
entry frames. They include all six fresh pairs per case, every assigned
T113 history and both archived S automatic runs. `prefix` counts unequal
live rows through 170. `held` counts unequal rows from 171 through 220,
including check 200 in the check stream. A control ends before that
interval. Later rows start after the cap. Tail counts distinguish
unequal shared rows from rows present on only one side.

The [ordered comparisons](actor-ordered.tsv) use one-based positions
for events, actions, warnings, damage callbacks, reads, reports and
playback selectors. `value` compares beat and digest on source zero.
`position` compares the actual advance counts and delivery windows.
The [within-recording differences](actor-within.tsv) use zero-based
positions for read order. Each reader published a state row for each
advance plus three more. Read order varied. Sorted operations with
multiplicity agreed. A dash marks an absent or inapplicable value.

The [births](actor-births.tsv) distinguish requested and measured
positions. [Aim](actor-aim.tsv) records the requested weapon only.
The [direction check](actor-directions.tsv) compares the first changed
aim sample with hold. Body yaw alone cannot explain the changed Y
component. The [playback calls](actor-native.tsv) keep each ship muzzle
emitter and projectile request in observer order. This table omits
the pose script and the root emitter. `t100` identifies the exact
[caller](../T100/requests.tsv). `afterDirection` marks queries beyond
the final sampled direction query. Ordinals cannot establish simulation
time or establish a successful writer call.

[Combat totals](actor-combat.tsv) separate requests outside the
listed weapon from [live family-1 births](actor-projectiles.tsv).
The hold subtraction uses the beat and army. A separate update on the
same entity and an update at a later beat count separately. [Later
births](actor-later.tsv) remain separate for each reader. The [target
layers](actor-layers.tsv) identify the last sample before each
[damage callback](actor-hits.tsv). The [health losses](actor-losses.tsv)
group callbacks between samples. A loss identifies the shooter only
when the sources support it. No single rack receives the combined loss.

The [gameplay faults](actor-faults.tsv) retain the line, preceding
sample, missing selector and complete stack digest per role. They
remain failures. They do not qualify for the startup exception.
The [offline tests](actor-evidence.test.mjs) recompute the state and
check streams, verify evidence boundaries and reject altered receipts.
These capped local cases establish neither an original peer's outcome
nor a finished game. Each intervention changes a complete authored
joint. It leaves the separate effects of the label and transform open.
