# T37 construction timing

The isolated sim-11 XSL0001 model changed factory creation by one beat in six of 15 stationary orders. Mirroring the accepted displacement reversed the error in each of three pairs. A uniform delay would worsen one side. The generated walk was absent from these trials.

## Stationary pairs

The expanded cases hold the requested site at (128, 16, 128) and the commander yaw at zero. All cases placed XSB0101 at (128.5, 16, 128.5). Offsets below are accepted site minus builder position in X and Z. Each value is the first target creation beat. The same numbered script tick showed the target and the commander's focus on it.

| Offset X | Offset Z | Reference | Sim-11 model |
| ---: | ---: | ---: | ---: |
| −7.5 | +6.5 | 56 | 55 |
| +7.5 | +6.5 | 55 | 56 |
| −6.5 | −3.5 | 58 | 57 |
| +6.5 | −3.5 | 57 | 58 |
| −3.5 | −7.5 | 59 | 58 |
| +3.5 | −7.5 | 58 | 59 |
| −9.5 | +0.5 | 57 | 57 |
| +9.5 | +0.5 | 57 | 57 |

The first [state, view and entry differences](comparisons.tsv) coincide with the earlier birth in each differing pair. The army field and resource use diverge one beat later. Each pair first fails its scheduled check at 100. Across these six trials, 386 state rows and 790 [ordered entry keys](changes.tsv) differ. The affected lanes are creation of unit 1, entity updates of unit 1 and lane n for units 0 and 1. No family 5 entries differ.

## Other observations

All seven stationary primary orders matched. From (128, 16, 120), headings of 0, +90, −90 and 180 degrees gave factory births at 55, 57, 57 and 59. The diagonal starts from (122, 16, 122) and (134, 16, 134) gave 55 and 58. The forward XSB1101 order gave 55. Every stationary order first showed Building at tick 54. For both structures, [usage](economy.tsv) started one tick after birth. Positive work, target fraction and health growth began two ticks after birth. Two [projectile births](events.tsv) occurred at beat 31 even in the passive control.

Only the longer order read the walk. The commander reported Moving from tick 53 through 153, Building at 154 and focus at 155. The factory appeared at 155. The isolated model, walk alone and both together each matched through 260. The other 16 scenes supplied no walk observation, so 32 potential walk comparisons were omitted.

## Limits

The [17 live controls](paired.tsv) agree with their plain readers across 2,167 states and 54 scheduled checks. All 53 reader conditions agreed with their respective observers across 7,023 states, 174 checks, 7,023 views and 33,211 entries. Each reader reproduced all 5,334 registrations. Every empty mount matched. The [methods](methods.md) and [validator](facts.test.mjs) describe the controls.

These calibration cases stop during construction. They establish a directional timing difference for the synthetic orders. They do not establish a mechanism, explain an entire match or establish behavior in a different seat.
