# Run the isolated T90 clock study

1. Keep revision 1 and all existing jobs intact. Read DESIGN.md and BASE.md.
   Use the independent project root, separately verified absolute sim-32
   kit path and ordinary pinned local tools. Use a fresh private directory
   for each trial and process. Keep evidence outside every input directory.
   Work from this folder in PowerShell with Node 24.

    ~~~powershell
    $env:D2_PROJECT = $project
    node --test offline.test.mjs
    node generate.mjs $project clock U $clockTrial $kit
    node verify.mjs $project $clockTrial
    ~~~

2. Check the 14 inputs and retain the receipt digest separately. The kit
   argument only supplies mount strings. The tool never reads or launches
   the installation. Follow the ordinary private process isolation and
   launch in tools/trial.mjs. Use $clockTrial/init.lua and
   $clockTrial/match.lua, speed 10 and stop beat 32. Reopen the untouched
   recording at focus -1 with the same init file. Keep process identities,
   warnings, access trace, registry, raw recording, both sets of state
   and scheduled checks, and all post-stop samples. There are no synthetic
   units to animate in the clock phase. The script still initializes armies.

3. Check each raw game.log. Use the corresponding role's variables for
   each invocation. A fault-free log needs no control.

    ~~~powershell
    node verify.mjs $project $clockTrial $clockLog
    ~~~

4. If the exact pre-begin SessionInit fault is present, preserve that
   rejection. Independently inspect the one traceback, package reads,
   timing and external control provenance. Only with a matching unrelated
   same-role, same-kit log, use the qualified mode.

    ~~~powershell
    node verify.mjs $project $clockTrial $clockLog --control $externalLog
    ~~~

5. Require 33 tagged rows, nine intervals and setupWait 4 in both roles.
   A non-null qualifiedException records a known fault. Check all warnings,
   outcomes, input identities, 33 live states and the scheduled check
   separately. Stop on any disagreement or unqualified condition. Never
   count delayed or missing reports as equal.

6. After both clock runs qualify, use a new directory for the first U
   repeat. Run and reopen it with the same settings. For each role supply
   the clock input directory and its raw log. The verifier checks the
   clock files and events again. Add --control $externalLog only when
   needed for that role. An unrelated control must contain no D2 rows.

    ~~~powershell
    node generate.mjs $project first U $trial $kit
    node verify.mjs $project $trial
    node verify.mjs $project $trial $log --clock $clockTrial $clockLog
    ~~~

7. Require spawn 5, setup 8, wake 10 and the original controller predictions.
   Retain any failure. After qualification, follow BASE.md in order through
   first H, A, M, controls U, H, A, M and attach H. Keep reserve unmeasured.
   The checker covers input bytes and tagged log events only. No service,
   release, or standalone result follows from the early-stop diagnostics.
