# T512 · Default negotiation in the isolated player installation

## Measured gap

The [player installer](../../Install-Play.ps1) selects the isolated Local
variant in T505. On that build the adapter plan always appends the two
zero feature masks. The [L36](../reference/fixtures/L36/method.md)
custom lobby control instead used the Native launcher with its explicit
negotiation switch and a separate local startup argument. A normal player
installation needs those two properties together, without a manual edit.

## Build and verification

Add one explicit Player profile to sim-108. Select it with
`-PlayerLauncher` for both PowerShell build and verification, or
`--player-launcher` immediately after the edition in the package tool.
Reject multiple, repeated, misplaced and unsupported profile selections
before preparing a destination. Preserve all historical, Native and Local
variants, including all manifest identities and the default build.
Keep independent reconstruction and simulation comparisons unchanged.

Starting from the exact isolated Local scripts, retain the batch entry.
In PowerShell retain the Native source's two adapter parameter declarations
instead of the historical integer bindings. Integer conversion before
validation can round a fractional input to a different valid choice.
Require the original string checks for a decimal port without leading
zeroes and for the exact seat digits. Remove the concatenation of the
two zero feature settings from the adapter argument list alone. Keep
the Player interface free of an override switch. Verify the source
and generated script hashes. Reproduce the manifest
independently by replacing only the byte length and SHA-256 of
`Play.ps1` in the Local inventory. Preserve file order, source and
revision metadata. Identify this digest as Player in the native replay
reader. A changed package may never identify itself by an edition label
or its path alone.

## Launch contract

A valid `-AdapterPort` in 1 through 65535 selects negotiation using the
unmodified engine defaults. Bind only to IPv4 loopback. The custom plan
contains `/gpgnet` followed by `127.0.0.1:<port>`. For automatic seating
append the existing explicit two-player arguments in order. Seat one
selects team 2, start 1 and UEF. Seat two selects team 3, start 2 and
Cybran. No feature, version, integrity, simulation or fix override belongs
in either plan. Keep local user directories, a private vault, fresh
settings and the existing local front end selection. Preserve LAN,
skirmish, map and replay arguments exactly. Adapter selection must
remain incompatible with these modes. Keep all inherited input checks.

## Acceptance

1. Test both bounds, custom mode, both automatic seats, invalid ports,
   invalid seats and mixed modes under PowerShell 5.1 and 7. Inspect
   the argument array returned without launching the game. Match the
   Local and Native controls with their respective explicit settings.
2. Build and relocate a fresh Player installation. Verify every file,
   compare the predicted manifest and require the previous Local check
   to reject the changed launcher. Repeat on a second fresh build.
   Change the player installer selection and its pinned manifest together
   after qualification. Keep the published installation instructions
   on the same single command.
3. Run the [private controller](../reference/fixtures/L36/method.md)
   on Silence Ridge in each host direction. Require separate Idle,
   CreateLobby, Lobby, peer connection, seat, ready, launch and result
   observations. Exercise a move and delayed self-destruction. Compare
   live checks and results by the [L37 rules](../reference/fixtures/L37/method.md).
   Cross-read both untouched recordings per match. Check authority,
   orders, body states, scheduled reports, final tick and results where
   measured. Report any unavailable stream and all diagnostic inputs.
4. Require unchanged isolated skirmish behavior under the player path.
   Protect the local profile against a changed source, mixed manifest,
   different map or mismatched command plan.

The local controller, diagnostic input, authored field and same-provider
peers cannot establish S3 or S5. No service sign-in, external opponent
or original map is part of this experiment.
