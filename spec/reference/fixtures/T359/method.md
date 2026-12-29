# T359 | Frozen sim-92 overlay

Apply mixed-92.tsv after T351. Its SHA256 is
c9fc92a4b4a8abbd29db690abd747c3b455d1a0f40223f1ef8a7903fa436bd27.
This comparison uses the 28 frozen cross92 inputs over installed sim-91.
It does not establish installed sim-92 or replay behavior.

| Input | SHA256 |
| --- | --- |
| sim-91 manifest | 52b836ec532a0fb1d27e9efe809c751ef845100155155521d87d44c70d18537e |
| all.json | a64362c54cc7eaaf2758ead9a553d5a0da65f02209fa54b61b209b0d776ce092 |
| all.jsonl | 2f5782e08e3a48cda63f921d9a25767bfbc6136e4ef08750d44b3c5933432ef1 |

Check the 28 paths, sizes and digests in order. Verify the eight models'
bindings, parents and rest transforms and the 20 actions' track bindings,
frame counts, duration bits and all signed keys against their declarations.
For repeated values carry the previous key. Apply the layer only to generated
inputs and retain the sim-91 package precedence. Verify the base inputs
against the manifest and providers.tsv. Use the T351 comparison method,
including each side's own case-sensitive binding at the same numeric slot,
and binary32 XYZ then WXYZ without quaternion sign changes.

Of 67 distinct mixed pairs, 66 have both inputs. Rechecked all 1,661
eligible comparisons against the read-only reference. 1,535 still match
existing pins. URA0107 groups 195 and 196 each retain 22 exact and 14 none.
Group 194 still has no generated idle action and no eligible pin. The
standard missing rule gives 22 omitted and 14 none. Both new digests cover
generated actions on retained models. Include every slot once.

| Group | Unit | New pins | Exact | None | Omitted | Different | Previously unobserved |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 170 | UEL0401 | 83 | 54 | 5 | 23 | 1 | 16 |
| 343 | XRL0403 | 43 | 26 | 17 | 0 | 0 | 0 |

UEL0401 slot 38 remains different. Without the new rows, 16 comparisons
lack a public binding. The new pins resolve two as exact and 14 as omitted.
The other 110 agree with the public-name comparison. Across all 1,661
eligible slots, 449 are exact, 780 none, 400 omitted and 32 different.

## Structural results

Run the V2 attachment audit on the base, the layer with prior pins, and
the layer with the extra pins. Join each changed channel by group and slot
to T349, T355 and T356. All 123 changed signatures match the screened
measurements, including 100 previously different and 23 previously
omitted. All 123 and the 18 corrected rest points match the reference
parent, signed rest components and scaled ancestor chain. No previous
exact channel, numeric chain, declaration or query regressed.

| Scope with pins | Exact | None | Omitted | Different | Extra | Unobserved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 482 groups, 11,428 slots | 5,524 | 2,698 | 2,628 | 559 | 19 | 0 |
| 545 entries, 13,012 slots | 6,143 | 2,942 | 3,058 | 850 | 19 | 0 |

Numeric chains improved from 5,948 to 5,966 exact. The remaining 1,246
have 1,037 local, 171 parent and 38 unavailable results at 680 first
unequal ancestors, down from 696. Declarations improved from 4,313 to
4,377 exact. The frozen query inventory remained unchanged.

XEL0209 AFold group 306 is the only new file. The generated SHA256 is
82ce0e1b978c9ddc603b86be1569d9671b7a2a631dab3f4c19b1d5f4d9574fe4.
Its 51 frames and duration bits 3fd55555 match. Slots 0, 3, 4, 11
and 12 match all signed keys. Slot 10 has no track on either side.
Slots 1, 2, 5 through 9, 13 and 14 remain omitted. The model and clip
are both generated, so group 306 needs no mixed pin. T355 loads.tsv
records one reference read in each of crossings-beach-a and
crossings-beach-p for the same verified input. Adding that evidence
to the frozen actions.tsv raises observed paths from 273 to 274, with
217 exact timings and 57 retained. Across all 477 paths, 326 timings
are exact, 133 retained and 18 missing. The counts describe structure
and file access only. The omitted channels remain open outside the
measured T355 scope.
