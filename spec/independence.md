# Source boundaries and review record

The new tree starts after `167ca16ca4736390d5324f472a7cde6c50c18f0f`.
The replacement commit removes the previous project from the current tree. Its files remain in Git history.
Do not treat the full Git history as a clean distribution.

## Roles and evidence

* The coordinator inspected the previous project and ran its tests before the decision to start over. The coordinator writes the functional specification, observes local reference runs and integrates new work. This role is exposed to prior work.
* Fresh implementation sessions receive the new specification, their file assignments and allowed interfaces. They may inspect the local scfa-re interface and format definitions to determine how to call the engine. They must write their own code. They may use new Switchyard inputs for integration.
* Implementers may not read the installed game, archived project, earlier Git history, previous chat transcripts or online game implementations. Access restrictions are instructions in a shared workspace. There is no operating system sandbox or independent human clean team.
* Record which files each implementer authored, the specification version, interface sources and tests. Review the diff for copied code, media, unexplained constants and dependencies on private files. A digest establishes file identity only. It cannot establish independent authorship.
* Run the reference through its normal local interfaces. Record commands, software revisions, profile, measured results and divergence ticks. Keep source data, raw logs, paths, recordings, generated local adapters and engine builds private. Send implementers only functional requirements and test discrepancies.
* Require both recorded peers and native results before reporting a compatible session. Report changes to the launch environment, scripts, catalogs or engine separately. Never relax a sync check to report a match.

## US and California review

US copyright distinguishes original expression from systems and methods of operation. Use only the functional facts needed for interoperability. Choose new artwork, names, text, layout, map data and code. The selection or arrangement of expressive elements also warrants review. [17 USC 102](https://www.law.cornell.edu/uscode/text/17/102)

Fair use turns on the circumstances. The Ninth Circuit considered intermediate copying for access to functional elements in particular interoperability disputes. Neither decision grants general permission to reproduce or distribute a game. [17 USC 107](https://www.law.cornell.edu/uscode/text/17/107) · [Sega v. Accolade](https://law.justia.com/cases/federal/appellate-courts/ca9/92-15655/92-15655.html) · [Sony v. Connectix](https://law.justia.com/cases/federal/appellate-courts/F3/203/596/474793/)

Use a lawfully acquired installation. Do not bypass access controls. The federal interoperability exception has conditions on access, necessity, purpose and sharing. This workflow does not rely on that exception. [17 USC 1201(f)](https://www.law.cornell.edu/uscode/text/17/1201)

Federal and California trade secret statutes distinguish independent derivation and reverse engineering from improper acquisition. Confidentiality duties and the means of acquisition still matter. [18 USC 1839(6)](https://www.law.cornell.edu/uscode/text/18/1839) · [California Civil Code 3426.1](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=CIV&sectionNum=3426.1)

Keep the engine separate. Check its [license at the test revision](https://github.com/Draiget/scfa-re/blob/3b137b2cb3253e84542a7d537c760cb0808627fb/LICENSE) before building. Keep personal builds on the builder's computer. Never include the engine or installed content in a project release.

This is an engineering record. It gives no legal clearance. Before distribution, US and California counsel should review the actual installation terms, prior exposure, engine integration, provenance, trademark use, similarity and the proposed package. No affiliation with the game or engine publishers is implied.

## What was separated

The specification at `ecede0c` defines the original Switchyard exercise. The installed skirmish work uses a second specification in [skirmish.md](skirmish.md). The map startup and AI cases developed alongside native tests. Their specification changes were written before the corresponding implementation requests, and some landed in the same commit as the implementation. Git alone does not establish that sequence.

The implementation sessions were separate Codex contexts on the same host. Each source note uses the first person for its assigned context. Paths starting with `.audit/` identify private working material, including temporary tests. Only the files in this repository are required to rerun the published tests against a personal engine build and, where indicated, a licensed installation.

| Work | Implementation record |
| --- | --- |
| Original terrain and mesh | [Terrain](sources/terrain.md) and [mesh](sources/mesh.md) |
| Game scripts and private mounts | [Simulation](sources/simulation.md) and [profiles](sources/installed.md) |
| Local command input and browser | [Driver](sources/input.md), [controller](sources/play.md) and [board](sources/web.md) |
| Installed commander controls and tests | [Skirmish](sources/skirmish.md) |
| Separate peers | [LAN](sources/lan.md) |
| Verification | [Proof](sources/proof.md), [matrix](sources/matrix.md) and [package](sources/packaging.md) |

The coordinator selected the original scope, wrote the specifications and documentation, tested and integrated changes, reviewed the manifest and wrote the reference comparison in `tests/compare_opening.py`. That comparison is test equipment. It uses a stock unit identifier only in a private test copy of the new map. No production implementation uses the prior repository as input. This is a process statement based on the session record. It is not a forensic determination.

The package checker covers all staged files for type and byte consistency, all mounted directories for extra files, and the two binary assets for reproduction. A manual review of the generators, scripts, tools and provenance is still required. The checker does not license any file, attest to the origin of a script or check a local installation.
