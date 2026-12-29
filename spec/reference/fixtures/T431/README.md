# T431 · Seven altered stock games

All seven [planned games](../../../changes/2026-12-29-stock-followup.md)
ended naturally. The writer and first reference reader agree on
145,012 live states, 2,906 checks and 35 timed army results. There
are 2,901 recorded check packets. The [installed results](sim-97.tsv)
separate missing packets from unequal computed checks. Match each
reader by its recording digest and keep civilian armies separate.

| Case | States | Checks | Missing packet | First sim-97 difference | Timed results matched |
| --- | ---: | ---: | ---: | ---: | ---: |
| S13 | 14,964 | 300 | 14,950 | None | 2/2 |
| S25 | 26,252 | 526 | 26,250 | None | 6/6 |
| S04 | 11,004 | 221 | 11,000 | None | 4/4 |
| S37 | 14,224 | 285 | None | 13,947 | 3/3 |
| S11 | 29,752 | 596 | 29,750 | 27,961 | 3/8 |
| S54 | 29,312 | 587 | None | 22,911 | 0/4 |
| S49 | 19,504 | 391 | 19,500 | None | 8/8 |

## Isolated input changes

The [trials](trials.tsv) preserve each ordinary recording and the
installed sim-97 manifest. Mount only the named [generated files](trials-files.tsv)
above the generated content, leaving packages and map precedence
unchanged. Record positive reads separately from files available
on the mount. Compare the entire native replay without observers.
The final column in the file table is a byte comparison against
the candidate. These tests are specific to each overlay.

* [S37](S37-13947.md) first changes a water timer. Restoring
  the observed death channels recovers 277 states and six checks.
* [S54](S54-22911.md) first changes the origin of a replacement
  unit's beam. Fixing the origin clears 4,772 of the 6,401
  differing states. [Two cannon launches](S54-23046.md) remain.
  Applying the signed transform before aim and recoil restores
  agreement through all four results. The recorded launch positions
  are exact. One reconstructed velocity component is ambiguous.
* [S11](S11-27961.md) repeats that beam problem. The corrected run
  recovers 1,721 unequal and 70 missing states, 34 unequal and two
  missing computed checks, and the remaining five timed results.
  It still lacks the reference's final stored packet.

[Inputs](inputs.tsv), [fields](fields.tsv), [launch](launch.tsv),
[provider reads](sim-97-provider-reads.tsv), [live and reader windows](sim-97-windows.tsv),
[events](sim-97-timed.tsv) and [diagnostics](diagnostics.tsv)
are screened measurements. Native recordings, original archives,
raw state and keyframes remain outside the project.
