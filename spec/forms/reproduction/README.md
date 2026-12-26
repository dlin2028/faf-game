# Independent model and clip rebuild

On 26 December 2026 a separate implementation produced the same **1,700 files and 112,211,708 bytes** as the sim-20 assembly. Every virtual path, byte count and SHA-256 matched on the first comparison. The [model and clip specification](../README.md) describes the data and the numerical conventions. [The file list](results.tsv) pins the comparison.

| Family | Files | Encoded bytes | Contents of the design tables |
| --- | ---: | ---: | --- |
| Meshes | 1,434 | 108,522,788 | 7,274 joints and 36,523 parts |
| Clips | 266 | 3,688,920 | 106,416 keys including repeats |

## Procedure and limits

The first author already had an implementation. The writer of the second encoder received a fresh brief, this project's prose specification for models and clips, and two declarative tables exported from our own designs. The writer reports reading only those files, the assigned operating instructions and the writer's own work. The writer had no supplied source encoder or reference outputs. The coordinator compared the finished checksum list with the preexisting manifest. This procedure used the same machine and model family. It is not an independent human legal review or technical isolation.

The [meshes](../meshes.jsonl) and [clips](../clips.jsonl) are necessary design inputs. Their contents are new choices made for the provider. Neither the slot observations nor the timing measurements alone specify that art. This test addresses reproducibility of the **independent provider**. It gives no evidence of equality to original model transforms, animation effects or match results.

## Repeat

Run in this directory under Node.js 24.24. Tests use synthetic inputs and cover all five primitive types, joint transforms, signed zero, repeated keys, record layout and rejection of invalid data. The second command encodes each file in memory and prints the table. It does not open game files.

```powershell
node --test reproduce.test.mjs
node reproduce.mjs
```

A comparison with an existing build should use the exact [sim-20 manifest](../../reference/fixtures/T42/replay.md). Take only `content/` entries ending in `.scm` or `.sca`. Drop the seven-character prefix `content`, leave the slash, join path, byte count and digest by tabs and sort ascending by ASCII path. Compare all three fields on every row. Repeating the original authoring process uses `node tools/forms.mjs` from the project root.

| Input or output | SHA-256 on LF text |
| --- | --- |
| Mesh designs | `af812774da3ad0092e4342a05cd52e7e9dde61d93b62ad1fe5a5bdf62e0f4bbb` |
| Motion designs | `60d338108deca4c4883d40526c3c70ccc62be91d7685792f06f2ebd1b5425bc3` |
| Result table | `0b4d73cb8e3c863b39a288136c985662d4437499f9ff6f342d6488440ab49f69` |
