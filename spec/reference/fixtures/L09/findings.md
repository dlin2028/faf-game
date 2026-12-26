# Both peers report connectivity

[Four trials](delivery.tsv) used the [delivery contract](dispatch.md). The private scfa-re test executable had SHA-256 `1bc4f666373f6993a01e400225c990c35d84024a5ccdcfe4ae5f74e6cac4c11b`. In each trial a hidden unmodified vanilla process and the private prototype used synthetic North and South identities. Each side received its normal UDP data on loopback. The vanilla process bound a wildcard socket. The [startup limitations](../L03/lan.md) apply.

- In 08 the vanilla guest received a welcome for slot 1, saw the host's list containing 1 and sent two type 159 messages with 234 and 99 payload bytes. Then came type 137 with the expected 0 and signed −1. The observer confirmed that exact report and the experimental host declined it as specified. Neither 159 had a receiver.
- In 09 the scfa-re guest received 132 and 137, entered the native lobby view as 1 and saw the same list. The vanilla host had no receiver for two 107 messages or the guest's ordinary 105 report.
- In 10 and 11 the additional reverse report mapping alone caused each host to report its guest's connection to 0. The guest again reported the host's connection to 1. The two earlier messages in each direction still lacked a receiver. The two list columns show the contents of the **remote** list seen by the reporting peer. The absent value in 08 and 09 means no corresponding event.

The two-way report establishes transport membership in both directions. No trial has assigned a player to a start position across client families. There has been no acceptance of a common scenario or game launch. The test-only mappings are outside the installation. The [next check](../L10/README.md) concerns the two outstanding messages.
