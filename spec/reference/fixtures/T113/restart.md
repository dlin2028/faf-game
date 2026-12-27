# T113. Freeze the edition-specific controls, 27 December 2026

Retain the first sim-33 Relay server as a rejected launch. The
ordinary server exited zero and wrote 33 states, then its adjacent
`scfa_diag.log` failed the exact tool-directory check. No reader,
clock or actor ran. Restart [the controls](controls.md) in fresh
directories. Give each process its own verified executable and
`scfa-lua.nx2`. Verify the directory before and after and retain
the adjacent log as output. Permit no other extra file. Retain all
earlier inputs. Change only output, tool and isolation paths.

The first launch also failed the literal [T90 signature](../T90/clock/DESIGN.md#fault-classification).
Replacing only the edition component of the warning path with `sim-32`
reproduces that digest. Freeze these SHA-256 values before the restart.
Hash the full warning without its terminator and separately the five
lines from the warning through the final frame, joined with LF and no
final LF.

| Kit | Warning | Warning and traceback |
| --- | --- | --- |
| sim-33 | `4152832b4709113407d086183c90e812faf63abfbb476d4975c3f82a51f7062f` | `e950d1ecd98eb542ed69786734d0e00fd276b20cdc31929bcfec7748e24254b6` |
| sim-34 | `6f60928d1109dbb7aa08f6cb5dd198cea8a649cc6a991266be1c33a3b1857073` | `bc544c9285248a57743dbc7f14fdace422dceae1f47d112ad5e84b1b4ebff91c` |

Record the strict rejection. Independently verify the one-component
substitution on each occurrence. Require the same complete five lines
in the same-edition Relay log for that role. Permit exactly one
before the trial begins and no further startup fault or traceback.
Keep all other diagnostics separate. Qualification here concerns only
this known initialization failure. These runs cannot count as clean
startup.
