#!/usr/bin/env python3
"""Audit a stock-engine run and index failures as well as successes."""

import argparse
import json
from pathlib import Path

import arena
import barrage
import clash
import exhibition
import film
import ground
import lobby
import lobby_film
import motion_replays
import nomads_check
import nomads_platforms
import orbital_film
import planning
import reference_motion
import session_audit
import standalone
import unit_rules
import vehicle_views
from combat import TARGETS
from commander import CASES
from evidence import check, sha
from package_check import check_package, manifest

LIVE = (
    "mac",
    "production",
    "crossing",
    "duel",
    "reactor",
    "skirmish",
    "woodland",
    "cross",
    "cross-production",
)


def damage_summary(data):
    runs = data["runs"]
    n = data["damage_seeds"]
    check(n > 0, "no damage seeds")
    summary = []
    required = set()
    for case, title in [
        ("lethal", "Courier damage and wreckage"),
        ("blackout", "Generator destruction and income loss"),
        ("rings", "Reactor damage at three distances and recovery"),
        ("contact", "Autonomous weapon fire"),
    ]:
        ticks = 1500 if case == "rings" else 300
        seeds = [17] if case == "contact" else range(1, n + 1)
        matched = 0
        for seed in seeds:
            key = f"{case}-{seed}"
            required.add(key)
            run = runs[key]
            check(
                run["case"] == case and run["seed"] == seed,
                f"wrong combat inputs for {key}",
            )
            if not run["issues"]:
                check(
                    run["A"] == run["B"]
                    and run["A"]["ticks"] == ticks
                    and run["A"]["observations"],
                    f"missing or inconsistent combat evidence for {key}",
                )
                matched += 1
        summary.append(f"| {title} | {ticks:,} | {matched} / {len(seeds)} |")
    if "target_cases" in data:
        check(data["target_cases"] == list(TARGETS), "incomplete firing tests")
        for case, (x, z, _) in TARGETS.items():
            key = f"{case}-17"
            required.add(key)
            run = runs[key]
            check(
                run["case"] == case
                and run["seed"] == 17
                and run["target_offset"] == [x, z],
                f"wrong target in {key}",
            )
            if not run["issues"]:
                check(
                    run["A"] == run["B"]
                    and run["A"]["ticks"] == 300
                    and run["A"]["observations"],
                    f"invalid match in {key}",
                )
    check(required == set(runs), "unexpected combat runs")
    return summary


def read(path):
    return json.loads(path.read_text())


def index(root):
    runtime = check_package(root / "runtime")
    package = read(root / "package.json")
    check(
        runtime == package["files"] == read(root / "manifest.json"),
        "package manifest changed",
    )
    scan = package["exact_match_scan"]
    check(
        scan["identical_files"] == [] and scan["archive_entries"] > 0,
        "no clean comparison scan",
    )

    def result(profile):
        d = read(root / profile / "report.json")
        check(d["package"] == runtime, f"wrong package in {profile}")
        return d

    session_rows = session_audit.audit(root, LIVE)
    for name in LIVE:
        result(name)
    mac = result("mac")
    codes = [mac["runs"]["idle-" + k]["code"] for k in "AB"]
    check(result("cross")["runs"]["boot"]["code"] == codes[1], "wrong isolated build")
    standalone_result = result("standalone")
    check(
        standalone_result["archive"] == sha((root / "faf-game.zip").read_bytes())
        and standalone_result["code"] == codes[1]
        and standalone_result["engines"] == result("cross")["engines"],
        "standalone archive, identity or engines differ",
    )
    for name, value in standalone.audit(root / "standalone").items():
        check(standalone_result[name] == value, "standalone results changed")
    neg = mac["negative"]
    check(
        neg["move_tick"] <= neg["first_difference"] <= neg["move_tick"] + 2,
        "altered move went undetected",
    )
    if "regression_sha256" in mac:
        check(
            mac["runs"]["regression-A"]["trace_sha256"]
            == mac["runs"]["regression-B"]["trace_sha256"],
            "saved replay failed",
        )
    census = result("census")
    lines = [
        "# RTS Core compatibility results",
        "",
        "**Incomplete. The stock engine refused both live mixed pairs before the first tick.**",
        "",
        f"Both sides ran `{mac['runs']['idle-A']['build']}`. A is the supplied base installation (`{codes[0]}`). B is the standalone package (`{codes[1]}`). The engine includes a game-code fingerprint in its network handshake. See the [A host](mac/refused-AB-join.log) and [B host](mac/refused-BA-join.log) rejections.",
        "",
        "## Scope and independence",
        "",
        f"- The [extracted prototype ZIP](faf-game.zip) ran Cinder Basin on macOS and in isolated Linux. [Every checksum and all sampled gameplay values](standalone/report.json) matched until the AI defeated the idle player at tick {standalone_result['ticks']:,}.",
        "",
        f"- [Catalog](census/report.json) registers {census['shared']} of {census['shared'] + census['missing']} reference unit IDs. {census['salvage_only']} are salvage-only entries. Registration does not establish gameplay support.",
        "- The [standalone Linux boot](cross/isolated/boot.log) had no network access or reference volume. Its 6,000-tick idle trace matched the local base control.",
        f"- The [runtime manifest](package.json) matched a clean build of {len(runtime)} files. A byte comparison found no identical content among {scan['loose_files']:,} loose files and {scan['archive_entries']:,} archive entries. This cannot establish copyright clearance.",
        "- These runs use the supplied base game. They establish no compatibility with an external FAF patch, the FAF lobby service, retail Moho, or the Nomads mod.",
        "",
        "## Live sessions and replays",
        "",
        "Each row passed a fresh comparison of both live tick streams. Network checksums trail the simulation while turns are in flight. Sent counts come from lockstep counters and applied counts come from the actual recordings. Orders with a future execution time can remain in flight at the end.",
        "",
        "AA and BB ran on macOS. For those rows each recording was then played back with both A and B. The last column shows the first tick at which those playbacks differed. The cross-platform rows ran B on both macOS and a Linux ARM64 container and compared playback on both systems.",
        "",
        "| Test | Live pair or host | Live ticks | Orders sent | Applied | Checksums matched per peer | Playback |",
        "|---|---|---:|---:|---:|---|---|",
    ]
    for row in session_rows:
        profile = row["profile"]
        diff = row["replay_difference"]
        playback = f"Differ at {diff}" if diff else "Match"
        lines.append(
            f"| [{profile}]({profile}/report.json) | {row['pair']} | {row['ticks']} | {sum(row['commands'])} | {row['applied']} | {row['matched'][0]} / {row['matched'][1]} | {playback} |"
        )
    lines.extend(
        [
            "",
            f"The negative control perturbed a move at tick {neg['move_tick']}. The first changed checksum was at tick {neg['first_difference']}.",
            f"The supplied game's UI logged {sum(result(n).get('reference_ui_warnings', 0) for n in LIVE)} headless callback warnings in these tests. The UI scenarios fail on candidate callback warnings. These scripted orders do not demonstrate human play.",
        ]
    )
    if "regression_sha256" in mac:
        lines.append(
            "A separate previously recorded Copper Relay session also matched on both packages."
        )
    if (root / "motion-replays/report.json").is_file():
        motion = motion_replays.audit(root, mac["engines"][0])
        lines += [
            "",
            "### Playback with the installed walking cycles",
            "",
            "Each recording was played unchanged on three builds. The last two columns compare against the supplied installation. Differences are the first tick with a different engine checksum. A match also requires identical sampled gameplay. The local build uses Kiln models with six motion tracks each from two installed animations. It is outside the standalone ZIP. These are offline replays of same-package sessions.",
            "",
            "| [Recording](motion-replays/report.json) | Ticks | Applied orders | Standalone | Local motion |",
            "|---|---:|---:|---:|---:|",
        ]
        for name, row in motion["runs"].items():
            values = []
            for key in ("B", "motion"):
                trial = row[key]
                values.append(
                    str(trial["first"])
                    if trial["first"]
                    else ("Match" if trial["same_observations"] else "Gameplay differs")
                )
            lines.append(
                f"| [{name}](motion-replays/{name}.log) | {row['ticks']:,} | {row['orders']} | {values[0]} | {values[1]} |"
            )
        lines.append("")
    for key, session in result("woodland")["sessions"].items():
        change = session["first_gameplay_difference"]
        if change:
            lines.append(
                f"On SCMP_016, {key} playback at tick {change['tick']} had commander health {change['A'][1]} in A and {change['B'][1]} in B."
            )
    lines.extend(
        [
            "",
            "## External maps and combat",
            "",
            "| Map test | Pairs matched | Ticks per pair | First difference |",
            "|---|---:|---:|---:|",
        ]
    )
    all_maps = None
    for name in ("maps-empty", "maps-human", "maps-ai", "maps-ai-47"):
        data = result(name)
        maps = {row["map"] for row in data["maps"]}
        if all_maps is None:
            all_maps = maps
        check(
            maps == all_maps and len(maps) == len(data["maps"]) == 40,
            "map suite incomplete",
        )
        check(
            data["matches"] == sum(not row["issues"] for row in data["maps"]),
            "bad map total",
        )
        first = min(
            (r["first_difference"] for r in data["maps"] if r.get("first_difference")),
            default="None",
        )
        lines.append(
            f"| [{name}]({name}/report.json) | {data['matches']} / {len(maps)} | {data['ticks']} | {first} |"
        )
    observer = result("observer")
    check(
        observer
        == planning.audit(root, root / "observer", observer["engine"], runtime),
        "observer data changed",
    )
    invalid = [k for k, v in observer["runs"].items() if not v["observer_verified"]]
    lines.extend(
        [
            "",
            "The idle player has one army and receives no orders. The AI tests use two armies and seeds 17 and 47. Original maps stay in local test vaults.",
            f"Separate [instrumented runs](observer/report.json) diverged from their own uninstrumented control in {len(invalid)} cases ({', '.join(invalid) or 'none'}). The table uses uninstrumented data.",
            "",
            "| [Commander test](commander/report.json) | Ticks | First checksum difference | First observed health or position difference |",
            "|---|---:|---:|---:|",
        ]
    )
    commanders = result("commander")["runs"]
    check(set(commanders) == set(CASES), "missing commander tests")
    for name, row in commanders.items():
        lines.append(
            f"| {name} | {row['ticks']} | {row['trace'] or 'None'} | {row['observation'] or 'None'} |"
        )
    lines += [
        "",
        "The commander test logs heading, pitch and world muzzle coordinates on every tick of each one-way engagement.",
        "",
        "| Test | Aim differs on this many ticks | Muzzle differs on this many ticks | First affected tick |",
        "|---|---:|---:|---:|",
    ]
    for name, (_, single, _) in CASES.items():
        if not single:
            continue
        row = commanders[name]
        aim, muzzle = row["aim"], row["muzzle"]
        first = min((v["first"] for v in (aim, muzzle) if v["count"]), default="None")
        lines.append(f"| {name} | {aim['count']} | {muzzle['count']} | {first} |")
    vehicles = result("ground")["runs"]
    check(set(ground.CASES) == set(vehicles), "missing ground runs")
    lines += [
        "",
        "### Ground vehicles",
        "",
        "The last four columns show the first difference in unit progress, health or position. The fire test observes a generator in each lane, so these columns can agree even when the projectiles differ.",
        "",
        "| [Trial](ground/report.json) | Ticks | First checksum difference | Kite | Rook | Anvil | Cairn |",
        "|---|---:|---:|---:|---:|---:|---:|",
    ]
    for name, ticks in ground.CASES.items():
        row = ground.audit(root / "ground", name)
        check(
            row == vehicles[name] and [row[k]["code"] for k in "AB"] == codes,
            "inconsistent vehicle data",
        )
        values = " | ".join(str(row["vehicles"][unit] or "None") for unit in ground.IDS)
        lines.append(f"| {name} | {ticks} | {row['trace'] or 'None'} | {values} |")
    if (root / "vehicles/report.json").is_file():
        views = vehicle_views.audit(root)
        check(
            views == read(root / "vehicles/report.json")
            and vehicle_views.gallery(views)
            == (root / "vehicles/index.html").read_text(),
            "changed vehicle images",
        )
        lines.extend(
            [
                "",
                "[Compare the four vehicles at matching camera angles and simulation ticks](vehicles/index.html). The viewer can show the full frames or enlarge both vehicles together.",
                "",
            ]
        )
    combat = result("combat")
    damage_summary(combat)
    if (root / "unit-rules").exists():
        catalog = result("unit-rules")
        measured = unit_rules.audit(root / "unit-rules")
        check(
            all(catalog[k] == v for k, v in measured.items())
            and all(
                measured[k]["ids_sha256"] == census["runs"][k]["ids_sha256"]
                for k in "AB"
            )
            and [measured[k]["code"] for k in "AB"] == codes
            and len(measured["differences"]) == census["shared"]
            and catalog["engines"] == census["engines"],
            "inconsistent unit catalog",
        )
        unit_rules.check_csv(root / "unit-rules", measured)
        check(
            (root / "unit-rules/index.html").read_text()
            == unit_rules.comparison_page(measured),
            "changed catalog viewer",
        )
        lines.extend(
            [
                "",
                "### Gameplay fields",
                "",
                "[Search the differences by unit ID, field or category](unit-rules/index.html)",
                "",
                f"The [catalog comparison](unit-rules/report.json) read {len(measured['unit_fields'])} fields per unit and {len(measured['weapon_fields'])} fields per weapon slot after game initialization. The reference has {measured['A']['weapons']} weapon slots and the candidate has {measured['B']['weapons']}. Both lists of IDs agree with the separate catalog test.",
                "",
                f"The [CSV](unit-rules/differences.csv) lists {sum(map(len, measured['differences'].values())):,} differences for {len(measured['differences'])} shared IDs. A dash means an absent value. Weapons are paired by slot number. Lua and engine defaults can supply equivalent behavior. Test the effect of each difference before changing the game.",
            ]
        )
    if (root / "reference-check").exists():
        detail = reference_motion.audit(
            root / "reference-check", runtime, result("commander")["engines"][0]
        )
        trials = detail["trials"]
        check(
            trials["standalone"]["runs"] == commanders,
            "different baseline in motion comparison",
        )
        lines.extend(
            [
                "",
                "### What changes when we use the installed weapon mounts",
                "",
                "These offline controls isolate weapon placement and motion. The normal package uses Kiln models. The second row substitutes the installed weapon mounts. The third keeps the standalone models and drives their hinges with six tracks each from the installed commander and light assault unit. Only the first row measures the standalone game.",
                "",
                "| [Data source](reference-check/report.json) | Commander trials matched | First ground checksum difference | First projectile pose difference | First target health or position difference |",
                "|---|---:|---:|---:|---:|",
            ]
        )
        for key, label in [
            ("standalone", "Standalone"),
            ("rest", "Reference mounts"),
            ("motion", "Kiln mounts and reference motion"),
        ]:
            trial = trials[key]
            fire = trial.get("fire")
            columns = " | ".join(
                str(fire[field] or "None") if fire else "Not run"
                for field in ("trace", "first_projectile_difference", "observation")
            )
            lines.append(
                f"| {label} | {len(trial['matched'])} / {len(CASES)} | {columns} |"
            )
        lines.extend(
            [
                "",
                "#### Firing in motion",
                "",
                "Each unit travels diagonally, comes to a stop, then comes back. Both passes must include fire in motion. The columns show the first tick that differs from the supplied installation. A dash means agreement through all 175 ticks. The Rook has two independently tracked muzzles.",
                "",
                "| Unit | Package | Chassis | Muzzle | Projectile pose | Target health | Checksum |",
                "|---|---|---:|---:|---:|---:|---:|",
            ]
        )
        for unit, title in zip(ground.IDS, ("Kite", "Rook", "Anvil", "Cairn")):
            for key, label in [
                ("standalone", "Standalone"),
                ("rest", "Reference mounts"),
                ("motion", "Reference motion"),
            ]:
                row = trials[key]["traverse"][unit]
                values = " | ".join(
                    str(row["first"][k] or "–")
                    for k in ("vehicle", "muzzle", "projectiles", "health", "trace")
                )
                lines.append(
                    f"| {title} | [{label}](reference-check/{key}/{unit}-B.log) | {values} |"
                )
        lines.extend(
            [
                "",
                "The firing trial compares every tick of all four lanes for 650 ticks. Both shells created vision and radar markers lasting 50 ticks each. Projectile comparisons include the entity ID, position and orientation. Commander trials additionally check heading, pitch and muzzle position when only one unit fires.",
                "",
                "[Standalone forward fire](reference-check/standalone/forward-B.log) · [Reference forward fire](reference-check/motion/forward-A.log) · [Motion control](reference-check/motion/forward-B.log) · [Vehicle control](reference-check/rest/fire-B.log)",
            ]
        )
    lines.extend(
        [
            "",
            f"[Damage and targeting](combat/report.json) matched in {sum(not row['issues'] for row in combat['runs'].values())} of {len(combat['runs'])} runs. [Salvage](salvage/report.json) tested {len(result('salvage')['runs'])} seeds.",
            "",
            "## Caldera AI exhibition",
            "",
            "Each team used four Kiln and four Nomads bases. Both peers used the same local development package. Each AI ran inside the simulation. Two UI drivers sent one factory order each. The map spans 4,096 simulation units per side, approximately 81.92 km at 20 m per unit. The terrain has eight parallel lanes.",
            "",
            "| macOS host | Ticks | Network checksums per peer | Raiders completed | Peak sampled units | Final health | Winner |",
            "|---|---:|---|---:|---:|---|---|",
        ]
    )
    variant = manifest(root / "nomads")
    meta = read(root / "nomads-provenance.json")
    check(variant == meta["package"], "changed Nomads package")
    engines = None
    for name in ("arm-host", "intel-host"):
        data = read(root / name / "report.json")
        check(
            variant == data["package"]
            and data["driver"] == sha(arena.DRIVER.read_bytes()),
            "arena input changed",
        )
        if engines:
            check(engines == data["engine_files"][::-1], "host role not reversed")
        engines = data["engine_files"]
        check(len(set(engines)) == 2, "expected two engine architectures")
        actual = json.loads(json.dumps(arena.audit(root / name, True)))
        check(all(data[k] == v for k, v in actual.items()), "arena report changed")
        logs = actual["logs"]
        lines.append(
            f"| [{name}]({name}/report.json) | {actual['ticks']} | {logs['host']['checksums']} / {logs['join']['checksums']} | {sum(a['raiders'] for a in actual['armies'])} | {actual['sampled_peak']} | {actual['health']} | Team {actual['winner']} |"
        )
    lines.extend(
        [
            "",
            "Each run agreed across the complete host and join traces and both playback traces. Compare the [ARM host recording](arm-host/host.rtsreplay) and the [Intel host recording](intel-host/host.rtsreplay). Intel ran through Rosetta. Adaptive network delays can change order ticks between matches.",
            f"The [local integration manifest](nomads-provenance.json) records {len(meta['assets'])} assets for {len(meta['units'])} native definitions from the supplied Nomads v115 checkout. Redistribution rights remain unverified.",
            "",
        ]
    )
    if (root / "nomads-standalone").is_dir():
        private_dir = root / "nomads-standalone"
        private = read(private_dir / "report.json")
        check(
            private["package"] == variant
            and private["archive"]
            == sha((root / "faf-game-nomads-dev.zip").read_bytes())
            and private["engines"] == standalone_result["engines"],
            "Nomads archive changed",
        )
        current = standalone.audit(private_dir, private=True)
        check(
            all(private[k] == v for k, v in current.items()),
            "Nomads standalone evidence changed",
        )
        lines.extend(
            [
                f"The [local Nomads development ZIP](faf-game-nomads-dev.zip) booted after extraction on macOS and in isolated Linux. Selecting Nomads in the idle player slot against a Kiln AI produced [matching checksums](nomads-standalone/report.json) through the end of tick {private['ticks']}. Keep this archive private pending rights review.",
                "",
            ]
        )
    if (root / "nomads-check").exists():
        folder = root / "nomads-check"
        report = read(folder / "report.json")
        check(
            report["package"] == variant
            and report["engine"] == engines[1]
            and report["commit"] == meta["commit"] == nomads_check.nomads.REVISION
            and report["archive"] == nomads_check.ARCHIVE_SHA
            and set(report["runs"])
            in (set(nomads_check.BASIC), set(nomads_check.CASES)),
            "Nomads comparison input changed",
        )
        matching = sum(
            row["trace"] is None and row["observation"] is None
            for row in report["runs"].values()
        )
        tick_count = sum(row["ticks"] for row in report["runs"].values())
        lines.extend(
            [
                "## Nomads v115 reference comparison",
                "",
                f"Both tick checksums and observations matched in {matching} of {len(report['runs'])} offline trials. A used FAF 3841 plus Nomads v115. B used the local exhibition package. Each case ran twice per side with matching repeats. One pass covers {tick_count:,} ticks per side.",
                "",
                "Roster trials compare entity IDs, health and 3D positions. Cannon trials compare target health, energy, cooldown and muzzle position. Orbital trials track the economy, work, ammunition and target health. The repair trial records health, elevation and orientation for three structures on a slope.",
                "",
                "| [Trial](nomads-check/report.json) | Ticks per run | First checksum difference | First observed difference |",
                "|---|---:|---:|---:|",
            ]
        )
        for name in nomads_check.CASES:
            if name not in report["runs"]:
                continue
            row = nomads_check.audit(folder, name)
            check(row == report["runs"][name], "Nomads evidence changed")
            lines.append(
                f"| {name} | {row['ticks']} | {row['trace'] or 'None'} | {row['observation'] or 'None'} |"
            )
        squad = report["runs"]["squad"]
        if "orbital" in report["runs"]:
            flight = report["runs"]["orbital"]
            spread = [report["runs"][key] for key in ("orbital", *nomads_check.SEEDS)]
            health = [int(item["A"]["last"][-1]) for item in spread]
            for side in "AB":
                check(
                    len({item[side]["trace"] for item in spread}) == len(spread),
                    "repeated seed trace",
                )
            check(len(set(health)) > 1, "no variation in reference impacts")
            warnings = sum("LaunchTacMissile" in s for s in flight["A"]["notices"])
            lines.extend(
                [
                    "",
                    f"After two orbital strikes the [reference target](nomads-check/orbital-A1.log) had {flight['A']['last'][-1]} HP and the [candidate target](nomads-check/orbital-B1.log) had {flight['B']['last'][-1]} HP. The reference emitted {warnings} LaunchTacMissile ability warnings in each repeat.",
                    "",
                    f"The orbital trial uses seed 17. Each numbered variant changes only the random seed. All {len(spread)} seeds produced distinct simulation traces on each side. The reference target ended with {min(health):,} to {max(health):,} HP.",
                ]
            )
        if "banks" in report["runs"]:
            banks = report["runs"]["banks"]
            lines.extend(
                [
                    "",
                    f"The [repeat launch](nomads-check/banks.lua) uses both light racks and upgrades to the heavy rack. The [reference target](nomads-check/banks-A1.log) finished at {banks['A']['last'][-1]} HP and the [candidate](nomads-check/banks-B1.log) at {banks['B']['last'][-1]} HP.",
                    "",
                    "The [repair scenario](nomads-check/repair.lua) strikes a factory, generator and extractor at ticks 5 and 702. The second hit interrupts the generator and extractor. The [reference](nomads-check/repair-A1.log) and [candidate](nomads-check/repair-B1.log) both resumed repair after 600 ticks and returned all three to full health.",
                ]
            )
        if "repair" in report["runs"]:
            controls = nomads_check.audit_controls(folder)
            check(
                controls == read(folder / "controls.json"), "changed control evidence"
            )
            lines.extend(
                [
                    "",
                    "### Deliberately altered Nomads simulations",
                    "",
                    "Each run changed one blueprint value in a temporary development copy. The verifier compared the full tick sequence with the original candidate run.",
                    "",
                    "| [Parameter change](nomads-check/controls.json) | Trial | First checksum difference |",
                    "|---|---|---:|",
                ]
            )
            for key, probe in controls.items():
                lines.append(
                    f"| [{key}](nomads-check/control-{key}.log) | {probe['case']} | {probe['first']} |"
                )
        if (root / "nomads-platforms").exists():
            platforms = read(root / "nomads-platforms/report.json")
            check(
                platforms.pop("engines")
                == {"intel": engines[0], "linux": standalone_result["engines"][1]}
                and platforms == nomads_platforms.audit(root),
                "Nomads platform evidence changed",
            )
            lines.extend(
                [
                    "",
                    "### Cross-platform Nomads trials",
                    "",
                    "The [platform comparison](nomads-platforms/report.json) checks the candidate on each platform against both native macOS ARM runs, reference and candidate. Each case must match every checksum and gameplay sample. Linux ran in a container without the original installation or network access.",
                    "",
                    "| Candidate | Cases matched | Ticks checked | Differing cases |",
                    "|---|---:|---:|---|",
                ]
            )
            for key, label in (
                ("intel", "macOS x86_64 via Rosetta"),
                ("linux", "Linux ARM64"),
            ):
                runs = platforms["platforms"][key]
                failed = [
                    case
                    for case, row in runs.items()
                    if not nomads_platforms.passed(row)
                ]
                ticks = sum(row["ticks"] for row in runs.values())
                lines.append(
                    f"| {label} | {len(runs) - len(failed)} / {len(runs)} | {ticks:,} | {', '.join(failed) or 'None'} |"
                )
        if (root / "orbital/report.json").is_file():
            check(
                (root / "orbital/index.html").read_text() == orbital_film.viewer(root),
                "orbital viewer changed",
            )
            media = read(root / "orbital/report.json")
            check(
                media.pop("movie") == sha((root / "orbital/salvo.mp4").read_bytes())
                and media == orbital_film.audit(root),
                "orbital film changed",
            )
            for side in "AB":
                check(
                    sha((root / f"orbital/{side}.png").read_bytes())
                    == media[side]["frames"]["5979"],
                    "incorrect orbital still",
                )
            lines.extend(
                [
                    "",
                    "### Heavy strike in both windows",
                    "",
                    "[Inspect each frame pair](orbital/index.html) with the recorded health, energy, reload progress and matching headless checksum.",
                    "",
                    "The [heavy strike comparison](orbital/salvo.mp4) shows the [reference](orbital/A.png) on the left and the [development build](orbital/B.png) on the right. The [camera audit](orbital/report.json) checks 130 frame pairs at ticks 5,890 through 6,019. Both windows ran the same orders separately. Their economy, ammunition, progress and damage samples agree with the headless trial through tick 6,040.",
                    "",
                    "The images show differences in projectiles, trails, impact effects, terrain decals and interface. The reference UI displays screenshot notifications during recording.",
                ]
            )
        check(
            report["refused"]
            == {key: nomads_check.refusal(folder, key, squad) for key in ("AB", "BA")},
            "Nomads admission evidence changed",
        )
        lines.extend(
            [
                "",
                f"The [reference host](nomads-check/AB-host.log) and [candidate host](nomads-check/BA-host.log) each refused the other build before tick 1. The engine identified the reference as `{squad['A']['build']}, Lua {squad['A']['code']}` and the candidate as `{squad['B']['build']}, Lua {squad['B']['code']}`.",
            ]
        )

        lines.extend(
            [
                "",
                f"The reference registered {len(squad['A']['nomads'])} Nomads IDs. The development build registered {len(squad['B']['nomads'])}, including the orbital frigate. The squad reference log contains {len(squad['A']['notices'])} Lua startup notices about preferences, collision dimensions and intel radii. No multiplayer compatibility with the reference is established.",
                "",
            ]
        )
        if "loadout" in report["runs"]:
            observed = report["runs"]["loadout"]
            for side in "AB":
                check(
                    all(
                        squad[side][key] == observed[side][key]
                        for key in ("code", "trace", "observations")
                    ),
                    "weapon inspection changed simulation",
                )
            same = observed["A"]["tick_1_entities"] == observed["B"]["tick_1_entities"]
            lines.extend(
                [
                    "### Weapon coverage",
                    "",
                    f"At tick 1 the two squad entity dumps {'matched' if same else 'differed'}. Reading the weapon data left the full 300-tick checksum sequence and position samples unchanged on each side. The engine also includes weapons, economy and random state in checksums. A matching entity dump alone cannot establish equivalence.",
                    "",
                    "| Unit | Reference weapons | Candidate weapons |",
                    "|---|---:|---:|",
                ]
            )
            for uid in nomads_check.UNITS:
                amounts = [len(observed[k]["weapons"][uid]) for k in "AB"]
                lines.append(f"| {uid} | {amounts[0]} | {amounts[1]} |")
            lines += [
                "",
                "[Reference probe](nomads-check/loadout-A1.log) · [Candidate probe](nomads-check/loadout-B1.log) · [Reference entities](nomads-check/loadout-A1.dump) · [Candidate entities](nomads-check/loadout-B1.dump)",
                "",
            ]
    launches = [("salvo-arm", engines[::-1]), ("salvo-intel", engines)]
    if any((root / name).exists() for name, _ in launches):
        lines.extend(
            [
                "## Live orbital strike on Caldera",
                "",
                "Two automated seats ran the local Nomads package with Caldera AI active. The Kiln player moved five tanks. The Nomads player enabled automatic overcharge, ordered four generators, requested the orbital upgrade and designated a strike. The commander loaded another salvo before the end of the match.",
                "",
                "| Host | Strike order tick | Reload complete | Checksums per peer | Held turns per peer | Winner |",
                "|---|---:|---:|---|---|---|",
            ]
        )
        for name, files in launches:
            data = barrage.audit(root / name)
            check(
                read(root / name / "report.json")
                == dict(data, package=variant, engines=files),
                "orbital test inputs or results changed",
            )
            host, guest = (data["logs"][k] for k in barrage.ROLES)
            lines.append(
                f"| [{name}]({name}/report.json) | {data['launch']} | {guest['ui']['rearmed']} | {host['checksums']} / {guest['checksums']} | {host['held']} / {guest['held']} | Team {data['winner']} |"
            )
        lines.extend(
            [
                "",
                f"Within each match both live peers and both replays agreed at all {barrage.TICKS:,} ticks. The two playback entity dumps matched and showed two missiles ten ticks after the order. Each one-tick fall in input delay holds one outgoing turn. The verifier accounts for these transitions separately from simulation ticks.",
                "",
                "[Arm host recording](salvo-arm/host.rtsreplay) · [Intel host recording](salvo-intel/host.rtsreplay) · [Missiles in flight](salvo-arm/replay-host.dump)",
                "",
            ]
        )
    for profile, title, folder in (
        ("window-kiln", "Kiln versus Kiln", "runtime"),
        ("window-nomads", "Kiln versus Nomads", "nomads"),
    ):
        window = root / profile
        if not (window / "lobby.json").is_file():
            continue
        proof = lobby.audit(window, root / folder, engines[1])
        a, b = proof["live"]["host"], proof["live"]["guest"]
        lines.extend(
            [
                "## " + title + " in two windows",
                "",
                f"Two automated players joined over loopback using one package. Both returned to the main menu after team {a['winner']} won at tick {a['end']}. The clients applied the same eight orders, including changes to both factory queues.",
                "",
                f"The last live network samples reported {a['matched']} and {b['matched']} matched checksums and zero desyncs. Both independent recordings reproduced the live commands and all {proof['match_samples']} sampled outcomes. Playback agreed at all {proof['playback_ticks_matched']} ticks.",
                "",
                f"[Window evidence]({profile}/lobby.json) · [Host log]({profile}/host/game.log) · [Guest log]({profile}/guest/game.log)",
                "",
                f"[Lobby]({profile}/{proof['images']['host/ready']}) · [Factory queue]({profile}/{proof['images']['guest/base']}) · [Host result]({profile}/{proof['images']['host/result']}) · [Guest result]({profile}/{proof['images']['guest/result']})",
                "",
            ]
        )
        if (window / "movie.json").is_file():
            _, clip = lobby_film.inspect(window)
            clip["movie"] = sha((window / "match.mp4").read_bytes())
            check(clip == read(window / "movie.json"), "changed windowed playback")
            lines.extend(
                [
                    f"[Accelerated host view]({profile}/match.mp4) shows {len(clip['ticks'])} live battle samples at eight frames per second with stills from the lobby and result screen. The clip is silent.",
                    "",
                ]
            )
    lines.extend(["## Rendering", ""])
    if (root / "exhibition/movie.json").is_file():
        _, movie = exhibition.inspect(root)
        movie["movie"] = sha((root / "exhibition/match.mp4").read_bytes())
        check(
            movie == read(root / "exhibition/movie.json"),
            "changed Caldera replay movie",
        )
        first, last = movie["camera_tick_range"]
        lines.extend(
            [
                f"[Watch the accelerated 8v8 replay](exhibition/match.mp4) or [open its final score screen](exhibition/{movie['result']}). The game ran through tick {arena.TICKS}. The UI recorded {movie['frame_count']} battle frames from ticks {first} to {last}, then the result. The silent video plays the samples at {movie['fps']} frames per second.",
                "",
                f"The [windowed run](exhibition/game.log) matched both orders, all {movie['samples']} battle summaries, all sixteen production totals and the final winner from the Arm host. [Capture manifest](exhibition/movie.json)",
                "",
            ]
        )
    if (root / "contact.json").exists():
        contact = read(root / "contact.json")
        _, captured = clash.inspect(root)
        captured["movie"] = sha((root / "caldera.mp4").read_bytes())
        check(
            contact == json.loads(json.dumps(captured))
            and sha((root / "caldera.png").read_bytes()) == contact["frames"]["1600"],
            "changed Caldera capture",
        )
        gaps = contact["missing_ticks"]
        coverage = (
            f"The movie holds the previous image at uncaptured ticks {gaps}."
            if gaps
            else "All 190 ticks have distinct capture timestamps."
        )
        lines.extend(
            [
                f"[Watch the opening engagement](caldera.mp4) in the Arm host replay, ticks 1550–1739. The camera follows one lane. {coverage} The rendered run agrees on both player orders and all 17 sampled battle summaries through tick 1700. A separate complete playback matched all 7,200 host checksums.",
                "",
                "![Caldera at tick 1600](caldera.png)",
                "",
            ]
        )
    if (root / "film.json").exists():
        media = read(root / "film.json")
        check(
            media["movie"] == sha((root / "comparison.mp4").read_bytes())
            and media["scene"] == sha(film.SCENE.read_bytes())
            and media["capture_driver"] == sha(film.FRAMES.read_bytes()),
            "film inputs or output changed",
        )
        for label in ("candidate", "reference"):
            _frames, checked = film.audit(root / ("film-" + label))
            check(
                checked == media[label]
                and sha((root / (label + ".png")).read_bytes())
                == checked["frames"]["0100"],
                "changed footage",
            )
        lines.extend(
            [
                "[Watch the silent 10.8-second comparison](comparison.mp4) at 10 captured frames per second. The reference is on the left. Both games received the same twelve starting objects and orders. Camera coordinates, pitch, heading and zoom matched at every sampled tick from 72 to 179. The images show tick 100.",
                "",
                "| Reference | Independent |",
                "|---|---|",
                "| ![Original](reference.png) | ![Independent](candidate.png) |",
                "",
                "The candidate still needs finer model and material detail, richer terrain, selection feedback, effects, audio coverage and interface work. No visual parity, performance certification or human multiplayer match is claimed.",
            ]
        )
    else:
        lines.append("No windowed comparison was recorded in this run.")
    lines += [
        "",
        "This report is local test evidence. Keep the reference media, logs, test vaults, and Nomads build outside the standalone package.",
        "",
    ]
    (root / "index.md").write_text("\n".join(lines))
    print(root / "index.md")
    # Admission failures are verified test outcomes but prevent a compatibility pass.
    return 1 if mac["rejected"] else 0


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("run", type=Path)
    raise SystemExit(index(p.parse_args().run.resolve()))
