# L03 · Recheck after the firewall prompt

The operator accepted the prompt for the installed client. Windows recorded an active inbound allow rule for that exact executable for UDP and TCP. This is separate from permission to execute a newly linked test binary. Do not change the firewall, application policy, computer accounts, binary names, versions or peer data. Do not launch the blocked binary.

Repeat the two direct [LAN trials](lan.md) on this machine after the operator's action. Use the supplied vanilla client and the verified standalone sim-17 installation. Start with the new host on Relay Plain, then the vanilla host on SCMP_012. Each guest calls only the indicated loopback endpoint. Do not use a public lobby or discovery. Keep the install and preferences separate. Observe the ordinary binds, receiver or pending messages, decisions, game start, recording presence, shutdown and accessibility deltas. Stop if an unintended peer appears. As in the original trials, vanilla may bind all local interfaces and attempt statistics. These trials do not demonstrate firewall behavior between two machines.

Judge the lobby result before the map result. Reaching an unhandled message means transport exchanged some data and admission is still open. A successful port bind alone cannot establish this. Require a normal version and session decision before testing map agreement or issuing commands. Compare with the opposite-role sim-4 and stock-map controls in [results](results.tsv). Report a changed response or lack of exchange separately from a successful join.

## Results

The [three trials](firewall.tsv) used standalone manifest `0b3e0d2c8e8619d591990767ef274ca4d8bea9eb62240117e60fc3d98b4d7e82`. The short trial ended while the guest was loading its UI. With the longer interval the standalone host established a connection and remained Pending with no listener for message 130. The vanilla guest remained Connecting. The reverse trial established a connection, then the vanilla host reported no receiver for message 100 and stayed Pending. The vanilla host read its own SCMP_012 in a background task. This says nothing about map agreement between peers. No game started, no tested destination acquired a recording, all six processes exited normally and all three accessibility deltas were zero after each trial.

Both directions reproduced the earlier lobby failure after the user accepted the firewall prompt. In these trials the client could exchange packets. An unhandled lobby message remains the first known admission issue. No test of the experimental client was run here.
