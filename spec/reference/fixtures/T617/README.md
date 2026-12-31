# T617 · Damage while walking and after release

Build the two [scenarios](../../../../tools/differential/rider-schedule.mjs)
on the T113 flat field as specified in the [measurement and intervention
procedure](../../../changes/2026-12-31-rider-damage.md). Run the
[paired runner](../../../../tools/differential/README.md) using an
unused private directory and the installed sim-120 manifest.

```powershell
node tools/differential/main.mjs plan --family riderDamage --out $cases
node --test tests/differential-damage-consumers.test.mjs
```

Keep the [two writer identities](reference.tsv) separate. The probe
adds pose, clock, transfer, motion and damage observations. All
154 common markers agree. Each reader agrees on 321 states and
views, seven checks and stored reports, and 9,609 ordered entries.
Both armies remain unresolved. The initial candidate runs were
excluded when the preliminary observer could not identify the
owner of a point. The complete [repeat series](arms.tsv) checks
the generated script, owner and selected slot for each arm.

## Results

The first unequal [observation](observations.tsv) on sim-120 is
the X coordinate of slot 2 on rider 2, tick 16, ordinal 301.
The first unequal [requested emitter](consumers.tsv) is event 3
on rider 8 at tick 25. It uses slot 7, route 0/2/7 and walk phase
67.5. The effect call and point reading are separate observations.

| [Walk controls](layers.tsv) | Unequal points of 7,949 | Unequal [requests](requests.tsv) of 22 |
| --- | ---: | ---: |
| Installed sim-120 | 1,272 | 8 |
| Slots 2, 7 and 11 | 636 | 2 |
| Slots 3, 8 and 12 | 636 | 6 |
| All six | 0 | 0 |

All readings keep the 150 observed script draws and 18 damage
groups. [All six riders](transfers.tsv) detach at 203. The
[phase records](phases.tsv) include 18 rest, 108 walk-only,
373 fold-only, four walk-then-fold and 100 fold-then-walk samples.
The fold clocks [hold](holds.tsv) at the end through 208 and
report time zero at 209. Event 22 at 279 uses the retained fold
followed by walk. Use [the parent stages](stages.tsv) to reconstruct
the applied pose. Rotation is derived from the parent and child
controls. The direct point readings are XYZ and forward direction.

Check [source and generated identities](pins.tsv), [actual reads](loads.tsv),
[selector and local words](controls.tsv), [six channels](channels.tsv)
and [unchanged supports](support.tsv). The combined layer restores
the full marker digest. Each ordinary comparison still has eight
surplus views and 176 entries after the limit. Each probe has nine
and 198. This establishes a placement difference in the capped run.
There was no demonstrated desync or change to an outcome.
