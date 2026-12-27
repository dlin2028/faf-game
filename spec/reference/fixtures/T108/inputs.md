# Rebuild the T108 test inputs

Run the [input checks](input.test.mjs) from the project root with
Node 24 or later. They read public specification files only.

```powershell
node --test spec/reference/fixtures/T108/input.test.mjs
```

The [generator](input.mjs) exports `inputs()`. It returns a virtual
stem and independent byte buffers. This function neither writes
to the installation nor launches a game. The [protocol](method.md)
defines when a trial may use each buffer. Use the [plan](plan.json)
for the descriptor, save, terrain, match and model digests.

| Buffer | Use |
| --- | --- |
| `scenario` | Append `_scenario.lua` to the stem. |
| `terrain` | Append `.scmap`. |
| `save` | Append `_save.lua`. |
| `clean` or `observed` | Append `_script.lua`. Supply one per private scenario. |
| `match` | Use as the two-line server assignment file outside the scenario tree. |
| `models` | B, M, H and I have the same virtual path on separate mounts. E has no file. |

Use the [script](queue.lua) as UTF-8, LF, no byte-order mark and
one final line feed. Replace the unique `local observe = false`
with `local observe = true` for the observed reader. Verify both
[script identities](scripts.json). Never combine treatments or
override the standard launcher's content.

The clean script emits five action records. The observed script
adds one order check at the split before that sample and one
sample at every tick. Match their sequence to the actual clock.
A sample includes the tick through the last store in
[T28 order](../T28/observations.tsv), separated by vertical bars.
Ticks and counts use decimal integers. Resources use `%.9g`.
Use the native entries to check the inventory timeline. A script
can record a completed action that had no effect.

Independent generation reproduced the eight fixed hashes for
the descriptor, save, terrain, match and four models. The
changed label and both Y translations are reversible byte for
byte. The [native size calculation](https://github.com/Draiget/scfa-re/blob/3478e1617c8d20e97d5ec1789c58b70ebf759406/src/moho/resource/RScmResource.cpp#L95-L97)
multiplies the largest span by 1.2 with binary32 inputs and result.
Only H changes the predicted size. A previous descriptor, changed first faction, repeated
owner and additional position edit each fail their identity
check. These checks establish the inputs only.
