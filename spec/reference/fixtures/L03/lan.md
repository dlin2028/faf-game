# L03 · LAN control

The pinned scfa-re source in `src/moho/app/CScApp.cpp` selects the standard host or join lobby before the legacy controller. Use one of the following argument lists at a time. Use a free local UDP port P. The last host argument is the scenario folder, without the scenario filename. `src/moho/ui/IUIManager.cpp` dispatches the lobby command on the user interface thread.

```text
/hostgame UDP P North Trial scmp_012
/joingame UDP 127.0.0.1:P South
```

Measure the host alone first. Set `SCFA_NET_LOCAL_ADDRESS=127.0.0.1` on the scfa-re test process. Observe the requested port and any discovery socket on port 15000. Keep an independent log, preferences and cache for each run. Require an actual host on the intended port before starting a guest, then inspect the resulting statuses. Do not broadcast or find real players. If the host exits or switches to another interface before it is ready, report the earliest failure. Do not start a guest on an unverified endpoint.

The control test uses the base data the installed peer loads and the stock map. Only the scfa-re control gets an explicit private mount. Do not include unrelated personal map or mod directories. The installed client keeps its stock settings. Check whether the stock client honors the command, which port it binds, which version it advertises and whether the game reaches an accepted session. An automatic Steam statistics request occurred at startup in the stock controller trials, including with the no-Steam argument. Do not describe those runs as fully offline. No service action or other player is required to test the LAN command.

Test the candidate on its own IDs with its unchanged resources. This test cannot establish a mixed stock match if the other client lacks that scenario. Never replace a name or a check to make different games appear to match. Distinguish IP connectivity, accepted versions, agreed scenario and rule content, start, completed match and two-way replay.
