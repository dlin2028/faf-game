# T26 · Follow-on operations in the longer games

The T23 control established the requested Contrail_Left selector for
UEA0204. After generating that binding, an ordinary sim-8 replay of
T23 case 010 reported twelve requests for Contrail_Right on the same
unit. Earlier observations did not establish the latter. Do not infer
symmetric names or indices.

For the T25 historical readers and subsequent sim-8 games, identify
calls that were reached only after an earlier lookup succeeded. Use the
same per-model attribution rules, fixed fields and staged controls as
[T23](../T23/README.md). Check each previously missing name against
its positive reference control and retain successful resolutions in
`model-queries.tsv`. Keep observed misses, script errors, suppressed
branches and new unresolved requests separate. Require a fresh positive
data operation before adding any resource. Preserve the original
registry, pass criteria, end interval, access and clean reader checks.
Do not edit the package, engine, installed clients or earlier data.

For the present series, first test only the already observed follow-on
request above. Extend after another recorded failure or data operation
identifies an actual consumer. Exclude asset details, arbitrary name
searches, assumed counterpart names, broad header scans and raw output.
Report how often an input was used before and after a change and how
the game otherwise evolved. A completed recording alone does not
demonstrate that a specific callback ran without errors.
