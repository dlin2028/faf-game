# Bounded retention of disk activity reports

The headless assessor reads one full trace for each playback. A settings run may retain thousands of result summaries. A generation identifier is a 16-character lowercase hexadecimal string. Retaining the identifier may keep its entire source string alive when the runtime represents it as a slice. Only the summary and the files on disk need to survive a completed case.

Validate the entire trace as before. Keep the exact identifier including leading zeroes. Confirm repeated matches and reject a different or malformed value. Keep the package names, operation counts, model and content counts and generation value byte-for-byte equal to the prior report. Materialize the returned identifier independently of the input text. Do not relax any check or alter the native recording, file or simulation. Avoid repeated work inside the loop.

Test with a separate Node 24 process and explicit garbage collection. Retain the reports of 32 different valid traces of at least 512 KiB each after releasing the inputs. Compare each result against the report of the corresponding short trace and check the total retained JavaScript heap growth after collection. Reject growth over 6 MiB, allowing space for runtime and allocator noise but excluding the retained 16 MiB of inputs. Use generated data. Separately compare saved native reports against reparsed disk traces. Keep any interrupted assessment and its resumed segments distinguishable.

## Observations

The synthetic test retained 16,991,320 bytes before the change. After the change it passed the 6 MiB bound. A separate Node 24 process with a 96 MiB old-space limit read the first 500 saved native traces, 1,346,923,441 bytes in total. Each report matched its original, including the identifier, counts, packages and commander reads. With all 500 summaries still live, measured heap growth after collection was 2,158,176 bytes. That measurement excludes native allocations and the operating system’s file cache.
