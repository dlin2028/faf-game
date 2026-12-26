# L23 development results

The [screened receipts](receipts.json) identify three private readers and four independent test executables. The [integration notes](integration.md) explain the source selection and controls. No recordings, mounts or private logs were used in this development verification.

| Reader | Link inputs | Native preflight refusals matching L22 | Synthetic facility result |
| --- | ---: | ---: | --- |
| S | 877 | 19 of 19 | Real default profile with no filenames. No D3D texture kind or user preference getter. |
| R | 883 | 19 of 19 | D3D resource lookup returned the registered native factory. Empty prefetch update, sentinel mapping and CPU byte retention succeeded. Getter still absent. |
| RP | 884 | 19 of 19 | Same resource behavior. The installed user Lua getter returned one for the standard version field and the supplied default of nineteen for a missing key. |

The extra R probe requested a GPU-dependent texture-size operation on the synthetic CPU resource. It exited 73 with the expected diagnostic. This verifies the stop before graphical device access. The three ordinary probes exited zero. All four checked that the models and animations registrations remained present and that an unknown kind, batch textures, the preference setter and the options getter were absent. The synthetic map check used eight newly written bytes. No image decoding or graphics device construction was attempted.

The preflight checks used the original L22 invalid-input suite for every reader. Each denial had the same stage and status as the corresponding L22 denial, with no change to the tested directory contents. A denial cannot establish acceptance of valid private inputs. The probes used separate entry points without replay arguments. They prove that specific facilities work on isolated synthetic values. Only the operator's controlled recording test can show whether stock initialization reaches those facilities or what happens to the later AI error.

## Build observations

Two initial capacity checks deferred the build before the first compilation. All twenty compiler and linker starts in the completed build had more than 2,000 MiB free commit and available physical memory. The minimum free commit at those starts was 2,210 MiB. These are start-time measurements, with no claim about peak working memory.

The first S link exposed the BCrypt difference between the private L22 authentication code and the release-only import list. Both the baseline and the S reader imported the same three hash functions. The check now compares each new reader against the verified baseline as detailed in the integration notes. All three final readers imported the same seven libraries. The baseline also imported SHLWAPI. The probes imported five libraries. No new library was added.

The first context extraction also included two interleaved depth-stencil definitions that cannot compile in this subset. The final source selection omits both. The corrected build linked all seven executables. Its one warning was the original preference-path separator becoming unused after removal of the disk-backed loader path. The warning is retained in the private compiler log.

Run `node --test deltas.test.mjs receipts.test.mjs` from this directory to check the screened receipts and synthetic comparison cases. Five delta tests and three receipt tests passed. These checks leave the original L22 diagnostic and the independent recording comparison unchanged.
