# Stock replay status

No [trial](results.tsv) proved playback. The stock client ran on
its ordinary installation. The assessor verified the executable
identity from [L03](../L03/README.md) and the two input hashes before
and after use. The bounded tests ended with an ordinary window close
and exit code zero. The recorded elapsed times include shutdown.

* The intact [SCMP_012 input](../T02/starts.tsv) used a map present
  in both environments. The stock log ended after splash and movie
  initialization. It gave no map, version or playback verdict.
* The host recording from [local pair 05](../L04/05.json) used Silence
  Ridge, which the untouched stock installation lacks. It also stopped
  at splash initialization. The test cannot identify the reason or
  attribute the outcome to the missing scenario.
* A stock launch with `/map scmp_012` reached the map, scenario,
  simulation, unit and build activity within the same time budget.
  There was no recording at the requested `/savereplay` path after
  closing. This supplies no input for the reverse playback test.

## Follow-up on SCMP_012

The [profile control](profile.md) captured an explicit replay load
error in a standard application dialog. The identical error class
was present on the original command line without the test profile.
This is stronger evidence than the earlier splash observation. It
establishes failure on this T02 input. The message gave no explicit
version or missing-map reason. The two tests lasted about 12.8 and
7.8 seconds respectively. Both processes then closed normally. The
stock copy of SCMP_012 was present in these tests.

The later tests inspected only the test process’s standard dialogs
and retained the failure class. A third test repeated the original pair
05 host recording with the same observation and no new profile. It
reported the same error class, with no specific reason, and exited
normally after 14.4 seconds. Neither recording was modified.

These observations distinguish successful application startup from
loading a replay. The tests sampled the owning process's network
endpoints. No unexpected address was seen in those samples. The
application logged Steam statistics despite the no-Steam launch
argument. Other processes and activity between samples were outside
that check. No account or public match participated in this test.

The controls used a fresh directory, a separate preferences name,
a dedicated cache and log, 1280 by 800 windowed output, sound and
movies off, and no bug reports or telemetry requested. No original
configuration, replay or installation file was changed. Windows
accessibility shortcut settings matched the baseline on exit.

## Recording with a named profile

[Record2](recording.md) repeated the live SCMP_012 launch with the
named profile. The program loaded blueprints, terrain, simulation
modules and individual unit scripts, including a production unit and
a resource structure. No replay appeared at the requested destination
or anywhere in the new test directory. It closed normally after the
47-second interval. Across 64 socket samples no unexpected endpoint
was seen for that process. There was again a Steam statistics log
entry. No existing user recordings or folders were searched.
The reverse direction still lacks a native vanilla input.
