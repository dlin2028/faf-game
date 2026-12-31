# T532 · Explicit null compression in Java replay files

Apply this clarification to [container inspection](../reference/replay.md#outer-faf-container)
for FAF 3840. Preserve the original file. The [Java client's
local writer](https://github.com/FAForever/downlords-faf-client/blob/f89813f18f44b79d3dff517c249cef693b31f795/src/main/java/com/faforever/client/replay/ReplayFileWriterImpl.java#L32-L63)
uses a metadata line followed by a Base64 Qt-compressed body.
Its [pinned Commons dependency](https://github.com/FAForever/downlords-faf-client/blob/f89813f18f44b79d3dff517c249cef693b31f795/gradle/libs.versions.toml#L1-L4)
[maps null to that encoding](https://github.com/FAForever/faf-java-commons/blob/7c450f09358d29e013aaf6086e6d28d905c3acaf/data/src/main/java/com/faforever/commons/replay/CompressionType.java#L11-L35).
This is a supported representation. The frequency of explicit
null in actual peer files remains unknown.

## Reader

Keep the 1 MiB metadata bound and 512 MiB decompressed limit.
Validate UTF-8, JSON and unique keys before selecting an encoding.
Use the top-level compression member.

| Value | Reader decision |
| --- | --- |
| Absent | Keep detection by Zstandard frame magic or legacy body |
| JSON null or string `zlib` | Require the legacy body |
| String `zstd` | Require Zstandard frame magic |
| Anything else, including the string `null` | Reject at container offset zero |

Reject conflicting declarations at the first byte after LF.
Preserve the original metadata, including explicit null.
For legacy input return encoding `zlib`. Decode Base64, read
a four-byte unsigned big-endian uncompressed length and inflate
exactly one zlib stream. Check the length, complete consumption
and the same raw replay validation as for an unwrapped recording.
Do not relax the raw-only requirement on native comparison paths.

## Verification and limits

Use the existing [synthetic vector](../reference/wire-vectors.json).
Replace only the two empty-object bytes of the legacy header
with `{"compression":null}`. Require the same 243 raw bytes,
stream digest and parsed commands. The prior inspector rejects
this input at offset zero. Try the same header on the Zstandard
body and reject it. Test wrong types, duplicate keys, conflicting
body, wrong length and truncation.

The reverse direction remains open. The [Java parser](https://github.com/FAForever/faf-java-commons/blob/7c450f09358d29e013aaf6086e6d28d905c3acaf/data/src/main/java/com/faforever/commons/replay/ReplayDataParser.java#L120-L160)
reads JSON before decoding the command stream. A native raw
recording lacks that header. File extension selection alone
cannot demonstrate successful playback. Retain the unmodified
recordings emitted by each admitted seat and verify opposite
readers using [the ordinary workflow](../GOAL.md#acceptance-criteria).
