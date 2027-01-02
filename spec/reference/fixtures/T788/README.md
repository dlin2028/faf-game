# T788 · The missing XRL0005 replay report

The [fresh recordings](arms.tsv) each store all 17 checks through
beat 800. [Both sim-132 reads](readers.tsv) reproduce them, including
the final digest. The ordinary file stored it after 804 advances and
the probe after 805. The [earlier T736 probe](../T736/arms.tsv) still
lacks that report. [Report placement](reports.tsv) distinguishes
a missing report from a matching computed digest.

Repeat the [same pair](../../../changes/2027-01-02-egg-replay.md)
by selecting only XRL0005 from T736's `eggRest` plan. Keep the same
jobs, private providers, generated field, 9821 seed and synchronous
logging. Preserve distinct fresh recording and manifest identities.
The [controls](proof.tsv) show a single server source and no native
player commands. Each process logged one known startup warning.

[Reference comparisons](comparisons.tsv) use `a` for ordinary and
`p` for probe. All core streams agree through the inclusive cap.
Each arm has 801 live states and views, 26,077 ordered entries
and 2,633 common markers. Each reference arm repeats its earlier
observations. This includes 32,765 probe markers, with 14,741 slot
samples, 6,972 body samples and 2,161 clock and slider samples.

[Installed comparisons](history.tsv) give the shared prefix and
SHA-256 for each stream. The through-cap digest covers LF-terminated
rows including the events header. Old and new file digests cover raw
bytes. Both installed marker files are unchanged from T736. Compared
with the reference, 1,623 shell-pose rows still differ in the probe.
The first is X at tick 82, row 659, on entity 2 slot 1. The ordered
marker comparison remains unequal. Production of URL0304 and the
live simulation streams match.

[Shutdown](shutdown.tsv) differs in views and entries from 821
in the ordinary comparison and 815 in the probe. Neither army
resolved in this capped scenario. Keep both outside strict replay
passes. Run `node --test tests/differential-egg-repeat.test.mjs`
to recheck the published evidence.
