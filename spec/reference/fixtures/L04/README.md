# L04 · Local pair

Use two unmodified copies of the pinned x64 desktop binary and the same
standalone installation. Follow [the LAN procedure](../L03/lan.md), using
the actual versioned folder of an original scenario, starting with
`relay_plain.v0001`. Require a private loopback game endpoint before
starting the second peer. Record wildcard discovery binds separately.
Each client uses a different local profile, log, vault and cache. Use the
ordinary exit action for a bounded observation. No other clients participate.

Check admission of the guest, persisted lobby state and map selection.
If the installed lobby permits a game start, retain two independent native
recordings. For the gameplay phase require matching initial positions,
settings, checks and outcome in both clients, a command from each, and a
separate fresh replay reader for each intact recording. Distinguish the
end of a bounded observation from natural victory. This control cannot
demonstrate vanilla interoperability.
