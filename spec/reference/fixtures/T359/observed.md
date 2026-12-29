# T359 | Additional reference action reads

Keep T254 unchanged. In current-read mode add the 60 paths in
observed.tsv to the 273 paths observed in actions.tsv. The supplement
SHA256 is c6a35888bc69de6f9593dc0002d868f0814504b7cdd6c1435f3df4356bc0b0c4.

## Join and validation

Join on exact normalized virtual clip path and winning provider.
Require every original read_in field for that path to be '-'. For a
unique group require the same decimal group number. For more than one
distinct group require '-' and credit only the path. The shared
/units/uab3202/uab3202_aopen.sca is read in T289 S51 and S52.
Neither group 67 nor group 389 receives an individual observation.
No read establishes which alias, unit, controller or phase used it.

There is one positive witness per path. Columns identify group, clip,
job, provider, reads, nativeSHA256, source and accessSHA256. Job names
are scoped to their source. The digest of the native recording must
match the named source job. Require positive integer read counts and
64 lowercase hexadecimal digits per SHA256. Reject duplicate paths,
unknown paths, provider disagreement, incorrect groups and a numeric
group on a shared path. As negative tests substitute a candidate
provider, set reads to zero or replace '-' by 67. The frozen view must
give the original counts with this supplement disabled.

## Evidence

The reference uses the pinned 3840 server and headless reader with
units.nx2 mounted ahead of units.scd. Check the ordered suppliers
against the source provider ledger or job manifest. Verify the native
recording bytes against the job SHA256, the original reader launch
against its replay, initialization and disk trace, and the winning
reference member against the action provider, frame count and signed
duration bits. Normalize slashes and ASCII case, remove only the exact
archive prefix and count read events for the full member path. Exclude
stat events, candidate runs, missing evidence and zero reads.

| Source | Reference evidence | Paths |
| --- | --- | ---: |
| T289 | Stock AI S01 through S54, selected strict passes | 29 |
| T358 | Fresh stock AI, S07 group 212 | 1 |
| T334 | Injury recordings | 27 |
| T342 | Firing recordings | 2 |
| T348 | crossings-beach-a, also checked by T355 | 1 |

For T289 and T358 use the named case's meta.tsv replay digest and
private reference reader access.txt digest. All selected stock cases
passed strict recording checks and matched the original live states
and scheduled checks. For the systematic jobs use the screened
manifest replaySHA256 and its outputs digest of access.tsv. Require a
reference-clean reader and independently recount the private reader's
access.txt events. All selected systematic jobs use ordinary recordings.
Each selected member has one read in its chosen job. These are
witness counts, not totals over all recordings.

Check movement-access, held-access, injury-access and fire-access
against the reference independently. They yield 11, 9, 17 and 0
distinct previously unobserved paths respectively. All 37 have
positive reference evidence. The movement table's candidate S51 count
of two for group 173 corresponds to one original read. Use one.
The fire-access witness for group 343 was already in T254.
T347/T349 crossings and T354/T356 travel add no distinct new paths
beyond T348/T355. The other 23 paths include one path-only witness.
Retain a single witness, preferring ordinary passes and the original
recording behind the existing measurements. Exclude four T343 entries
whose private reader logs were unavailable. All their relevant paths
are independently covered. No native jobs were launched for T359.

## Timing coverage

| Scope | Paths | Retained | Exact generated | Missing |
| --- | ---: | ---: | ---: | ---: |
| T254 on sim-91 or cross92 | 273 | 57 | 216 | 0 |
| Current reads on sim-91 | 333 | 77 | 253 | 3 |
| Current reads on frozen cross92 | 333 | 77 | 254 | 2 |

Of 477 declared paths, 144 lack a confirmed read in this scope.
In the frozen cross92 layer group 306 now matches timing. Two confirmed
paths remain missing. Group 386 /units/xsb3102/xsb3102_aupgrade.sca
was read in T289 S11 and S30 and has 45 frames and duration bits
3fbbbbbc. The shared open action has 76 frames and duration bits
40200000. File access and matching timing alone leave individual
channel effects, runtime pose, random draws and replay impact open.
