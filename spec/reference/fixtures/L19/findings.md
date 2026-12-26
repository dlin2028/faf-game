# The development configuration reached the lobby API

Moving the [verified development program](../../runtime-inputs.tsv) and its two graphics libraries into an isolated directory without loose UI files selected the embedded scfa.nx2. The same missing ScaleNumber occurred during UI setup. The program stopped at a breakpoint (exit −2147483645) before the requested UDP port was bound.

The [empty development data folder](loose.md) selected the empty mount. The program now reached StartHostLobbyUI and bound the requested port on loopback. **Hosting failed** at the call to `CLobby.HostGame`. The UI passed two arguments. The engine requires one, including the lobby object itself. There was no host UID or guest. The scheduled local exit completed with status zero despite the UI error.

The programs and both libraries matched their input hashes after both trials. All three accessibility comparisons showed zero differences in both trials. No game started. A bound UDP port or successful process exit alone would give a false positive.
