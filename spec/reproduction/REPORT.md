# Assembling the provider from the handoff

The goal was to produce the complete data tree using only the brief and its three independent writers. The assembler reads the design tables, applies the sim-24 overlay to the original JSON lines, renders the assets, and adds the wreckage prop and mount file. It checks each generated length and SHA-256 against a fresh read of the staged tree.

Use Node 24 on x64. From a writable folder containing the trusted `brief` directory, choose new sibling names with existing parents. The tests create disposable directories in the working folder.

```sh
node --test brief/reproduction/assemble.test.mjs
node brief/reproduction/assemble.mjs brief first first.tsv
node brief/reproduction/assemble.mjs brief second second.tsv
node brief/reproduction/assemble.test.mjs first first.tsv second second.tsv
```

Both builds on Node 24.24.0 produced 6,276 files totaling 2,664,072,457 bytes each. Seven portable tests passed, including checks for altered staged files, links, conflicting paths and unsafe edition changes. The eighth test matched both ledgers to disk and compared every file byte for byte. No paths or bytes differed.

The assembler prints the normalized edition table hashes. The handoff supplied no edition digests or historical ledgers. Independent comparison and runtime testing belong to the assessor.
