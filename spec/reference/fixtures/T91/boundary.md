# T91 · Second comparison protocol

Keep the [timing protocol](method.md) unchanged except for how the
view stream is bounded. The first passive attempt stopped before an
observed empty run. The clean empty run wrote 174 packets while the
reference wrote 173. All 173 states, four checks, 5,334 registrations,
173 shared packets and 663 shared entries agreed byte for byte.
The extra packet had four entries after every sampled state and
after the live stop at 160.

Two explanations remain. An empty mount might change behavior, or
the reader might keep producing packets as it closes. Reuse that
exact live recording. Reopen the same reference and empty conditions
with and without observation. Do not rerun the original server.
Record the extra packet in the failed attempt separately. Varying
lengths within a condition would reject a fixed length determined
by the mount alone. Equality in the shared interval can only test
behavior in that interval. The boundary mechanism remains open.

In each run require the exact recorded advance count plus three
state rows, all scheduled checks and one view per beat at least
through the last sampled state. Verify all packets and their entries,
including extra packets, in consecutive beat and declared lane order.
For comparisons requiring equality, require the same complete
registration, state and check files, the same view and entry bytes
through the last sampled state, and the same packets and entries on
any additional shared beats. Count unmatched view rows and entries
after both state streams separately by side, including direction and
first unmatched beat. Do not count these as equal rows. A missing
required packet, gap, bad count, malformed digest, earlier difference
or changed action stops the study. Keep the first two reference and
the first clean empty measurements as external checks.

For all other cases apply the same rule to every observer pair.
Use the original event predictions and inclusive live limit for
treatment comparisons. Keep all later differences and unequal lengths
separate. Before continuing require an independent prefix comparison
of the passive controls. Verify rejection of a missing view, missing
entry, changed digest and altered shared tail on synthetic rows.
A complete-recording or service claim requires separate evidence.
