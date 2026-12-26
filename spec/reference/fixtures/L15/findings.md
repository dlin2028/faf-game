# The guest shows its own seat and no host

The [guest observations](views.tsv) used the same private executable as [L14](../L14/findings.md). In 24 and 25 the changelog covered the player list. Treat both as unobserved. The repetitions used a larger test-client window and Escape at 14 seconds in that client only. Neither player took any further action. The seventh and ninth guest frames agreed in each repetition. No frames are distributed.

- In 26 the sim-29 guest displayed the host in slot 1 and itself in slot 2 with the expected faction icon. Both slots were occupied. A peer was linked. Relay Plain appeared with its thumbnail and two starts. Neither player was ready.
- In 27 the same guest displayed itself at slot 2 with the matching icon, but slot 1 remained available. The interface counted one player over a capacity of 16. The map area stayed empty. The guest was still waiting for other players. The original host was running SCMP_012. Both sides reported a transport connection.

The **guest adopted its seat** despite the absent GameInfo. Displayed capacity 16 is a local UI observation. It cannot establish the number of players supported on the selected host map. Neither player was made ready. The four pairs closed cleanly with no accessibility changes. The outstanding difference is now a missing host and game configuration at the guest.
