# Run the T95 frame diagnostic

See [the three completed orientations](findings.md) for evidence.
Read [METHOD.md](METHOD.md) and the [predictions](predictions.tsv).
Use Node 24 and PowerShell in the T95 directory. The defaults use
the project four directories above T95 and the sibling T90 clock
directory. For an isolated copy supply absolute D1_PROJECT and
D1_V2 environment variables. Neither command below launches a game.

## Check the design offline

```powershell
$nodeOptions = @('--single-threaded', '--max-old-space-size=24', '--max-semi-space-size=1')
node @nodeOptions --expose-gc offline.test.mjs
```

This checks the synthetic mesh, the isolated changes to the V2 inputs,
all three predictions and the negative controls. For a disk test also
set D1_SCRATCH to an existing absolute private directory outside all
inputs. The test keeps an isolated directory containing synthetic
logs and generated inputs. Never use them as observations.

## Prepare one level trial

Use the same verified absolute sim-32 kit argument as the qualified
[V2 clock trial](../T90/clock/RUN.md). Assign it to `$kit`. Use a new
`$trial` directory outside the project, kit and all prior inputs.
Keep logs and captures elsewhere.

```powershell
$phase = 'level'
node @nodeOptions study.mjs generate $phase $trial $kit
node @nodeOptions study.mjs verify $phase $trial $kit
```

Record the receipt digest separately. Both commands must report
14 files and untested observations. The kit argument supplies a
mount string. Check the actual kit separately. Only one experimental
mount is allowed. Never overlay this mount on another T90 or T95
attempt. Recheck the script and mesh reads on each role.

## Compare native observations

Use the ordinary private server and reader procedure in T90 with
the new trial's init.lua and match.lua. Record at speed 10 to beat 32.
Read the untouched recording with the same initialization at focus -1.
Retain evidence of identities, mounts, tool versions, profiles, reads,
status, diagnostics, complete live states, checks, results and tails.

For each role assign the new raw log to `$log`. Set `$clockDir` and
`$clockLog` to the original verified V2 clock U trial and corresponding
role's raw clock log. Never use a controller attempt as the clock.

```powershell
node @nodeOptions study.mjs verify $phase $trial $kit $log $clockDir $clockLog
```

Keep the original verdict. If the documented startup exception occurs
on either log, inspect both complete logs and the unrelated control.
Supply that control only after independently verifying the same kit,
role, exact diagnostic and provenance.

```powershell
node @nodeOptions study.mjs verify $phase $trial $kit $log $clockDir $clockLog $externalLog
```

Require 55 D1 rows, 33 clock rows and setupWait 4 per role. A non-null
qualifiedException on either log records a fault. Inspect both warning
counts. The verifier compares inputs and marked rows. It cannot identify
the role, qualify a control's provenance or validate the remaining
simulation evidence. Independently compare both roles, including every
live and scheduled sample. Stop on the first failure in METHOD.md.

After a level pass repeat in a fresh directory with phase `oblique`.
Keep `reserve` unopened until both comparisons have passed review.
Then use the same procedure and a fresh directory. Do not change
the table or recorded sample times. Preserve every attempted result.
