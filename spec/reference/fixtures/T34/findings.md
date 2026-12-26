# T34 · F6 stationary beam comparison

**Five of the eight recordings first differ at beat 54.** In turnplus, turnminus, reverse, shift and oblique, the F6 beam changes both position and orientation on the same numbered beat that the T30 commander first reports Building. Both changes remain visible at beats 55, 70 and 100. The published commander position and orientation stay bit-for-bit constant across the five samples in both arms of every scene. Front and power also report Building at tick 54 and remain exact. Idle stays exact without an order.

Across the full 1,788 beats, only the first army's beam update differs. Its 675 changed entries coincide exactly with the 675 differing states and views. The four shorter affected recordings differ on all 87 beats from 54 through their cap at 140. Reverse differs on all 327 beats from 54 through 380, including 20 beats after its last Building report at 360. All later reverse beats through 420 agree. Ten of 38 scheduled checks differ, first at 100. These interval results use update and state digests. Component comparisons cover the five selected beats only.

| Beat | Changed beam updates | Position x | y | z | Quaternion w | x | y | z | Digest only |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 53 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| 54 | 5 | 5 | 0 | 5 | 0 | 5 | 0 | 4 | 0 |
| 55 | 5 | 5 | 0 | 5 | 0 | 5 | 1 | 4 | 0 |
| 70 | 5 | 4 | 0 | 5 | 0 | 5 | 4 | 4 | 0 |
| 100 | 5 | 4 | 0 | 5 | 0 | 5 | 4 | 4 | 0 |

Each component count is out of eight scenes. At 70 and 100, reverse differs only in position z and quaternion x. No snapshot was missing. A stationary published commander does not establish whether an internal aiming or construction control stayed fixed.

## Identity and timing

The recorded match placed faction 3 first. The original [T30 script](../T30/driver.lua) selected the first army using Lua index 1. Its [actor records](../T30/actors.tsv) identify commander URL0001 as unit 0. The native packet lane reports army 0. The selected update IDs are `00000000` for that commander and `50000000` for the army's first collision beam, following the [T09 public packet convention](../T09/README.md) and [T30 F6 identification](../T30/f6-findings.md). The observer reports IDs and transforms. It provides no separate parent link.

The unmodified T09/T27 observer used each original clean script with focus -1 and packet seat 0. For every selected beat, the observer's packet number matched the numbered ordered update and the existing T30 script's tick record. The script runs separately and samples the commander from tick 30. Its first Building report is 54 for all seven build orders. The F6 packet differences begin at 54 in the affected cases without applying a tick offset. The matching numbers establish alignment at tick resolution. They do not establish a causal order within a tick.

## Evidence and verification

The 16 observer replays used the eight unchanged recordings, each with the reference profile and the isolated F6 model. No walk was read. The reference state and check streams matched the live recordings through their original stops. For each arm the packet observer reproduced the pinned clean and ordinary T30 observation streams in full through the stop. The private checks included scene, script and replay identities, exact model origin, all 5,334 ordered registry entries, and ordered states, checks, views and entries. Shutdown packets are excluded.

* [Metadata](metadata.tsv) identifies the tools and inputs. [Passes](passes.tsv) uses T30's four-stream digest convention. The read codes R- and G- indicate the reference and generated model respectively, with no walk.
* [Snapshots](snapshots.tsv) contains the selected signed decimals and their binary32 hexadecimal words in position x, y, z and quaternion w, x, y, z order. The update column gives the original ordered entry digest. Building is the commander flag from the prior script pass.
* [Changes](changes.tsv) counts different components per role and beat. State refers to the whole simulation. Entry refers to the named update. [Intervals](intervals.tsv) gives full coverage including the stop. The beam row covers only ID 50000000. Other covers every remaining ordered entry.

Run `node --test facts.test.mjs` for the portable checks. Run `node validate.mjs ../T30` beside the original T30 tables to cross-check their identities and counts. These checks operate on the screened evidence. Native reproduction requires the private recordings and observer.
