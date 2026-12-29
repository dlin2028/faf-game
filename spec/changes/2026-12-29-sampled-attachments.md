# T383 · Numeric attachment coverage

Report sampled points separately from unit orders. A factory can
finish a product on the expected script tick while its position at
creation makes a live update unequal. The T376 flat pilot demonstrates
this distinction. Preserve the existing mechanic applicability list,
the actual access counts and the separate live and ordered comparisons.

Expand the screened control paths by exact model and scale over all
675 IDs. Retain each ID and variant separately. Include a row for
every addressable numeric slot even when no trial sampled it. Include
the parent chain and first differing ancestor from the structural
comparison when present. Leave that field null for other slots.
A structural difference does not imply a live failure. Preserve units
without a resolved layout in units.jsonl and report their count
separately. They have no assumed numeric slots.

Consume each trial's existing events.points under its exact ID and
decimal slot. Keep the case and first observed unequal tick, stage,
field and values. Do not combine different owners, advance the tick
or transfer coverage to other aliases. A point can have both a
passing and failing case. Classify it as different if any row differs,
matched if at least one row was compared and all agree, otherwise
unobserved. An ordered difference can reflect a missing marker.
Read the aligned stage totals before assigning a cause. These
observations can be XYZ and forward vectors. Do not infer a complete
rotation from a direction or a gameplay read from a diagnostic sample.

Write points.jsonl in inventory and numeric slot order. Count slots,
case and slot comparisons, sampling owners, compared rows and unequal
rows in coverage.json. Preserve both the live status of each contributing
case and the point status. Reject duplicate cases, invalid IDs, unknown
or noncanonical slots, inconsistent first differences and invalid
counts. Verify an unobserved alias, a single changed field in an
otherwise matching case, a mixed pass and failure, and a missing
marker. Compare the unchanged operation and state totals before
and after enabling the report. Do not use a diagnostic overlay for an
installed structural audit.
