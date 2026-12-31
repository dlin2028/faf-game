# T534 · Rebuilt and relocated Syrtis Plateau installation

Follow the [installation specification](../../../changes/2026-12-31-standalone-syrtis.md).
The builder worked from the verified [T513 Independent](../T513/README.md)
and a separate [T525](../T525/README.md) generator output. All 6,609
files matched the corresponding [Player](../T529/README.md) paths,
byte counts and hashes. This includes 191 external runtime files.
The remaining 14 Player files contain launch and local play support.
The separate installation has 62 scenarios, totals 3,529,065,885 bytes
before the manifest and has manifest SHA-256
`69181eab65511c35a35ab091d0a0d7448773ad0083cbc18317b8b8603ab52db4`.
The builder rejected a single changed bit in the generated field.

## Repeat

Use Node 24 on Windows. Set `$Independent` to a T513 Independent
installation and `$Fields` to the directory containing just the newly
generated T525 map folder. Use separate new locations outside both
inputs. Move the completed installation to a fresh location, then
set `$Relocated` to that directory. Use the pinned headless tools
with the [T529 Player](../T529/README.md).

```powershell
node spec/reproduction/syrtis.mjs install $Independent $Fields $New
Move-Item -LiteralPath $New -Destination $Relocated
node spec/reproduction/syrtis.mjs check $Relocated
node tools/syrtis-exchange.mjs "out/Neroxis Player" $Relocated $DefaultRun default
node tools/syrtis-exchange.mjs "out/Neroxis Player" $Relocated $NoRushRun norush
```

Both run directories must be new. Repeat either exchange command
with `--review` to recheck the preserved launches and outputs in
place. Only screened measurements are included here.

## Results

| No rush | Terminal beat | Equal live states | Equal checks | Player advances | Independent advances | Reports at different positions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Off](default.json) | 6255 | 6256 | 126 | 6267 | 6268 | 96 |
| [1](norush.json) | 6631 | 6632 | 133 | 6643 | 6641 | 108 |

Each row represents two new games with the same input and four
playbacks. Both native headers matched the [T531 reference](../T531/README.md)
within each case. Both writers recorded the server source, unit
advances and the same ordered checks. No human orders were present.
The first byte differences at offsets 3999 and 4666 were placement
of the beat 50 and beat 150 reports respectively. The other length
differences come from one or two extra advances after game end.

All eight readers matched the T531 state, check, ordered Sync,
lane and registration streams including the two shutdown states.
Each reader registered 5,334 entries. All players built units and
team 2 won both settings. The reader file traces and eleven mount
checks cover engine loads. Each process reported seven other
warnings and one preferences warning.

These are real relocated installs and isolated headless runs
on one computer. They reuse a previously built Independent base.
They do not establish whole-machine isolation from the original
installation, a clean retail desktop install, service delivery
or exchange through the public lobby.
