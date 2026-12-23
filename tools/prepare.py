"""Build High Plain offline or verify its installed files against a fresh build."""

import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import tempfile

if __package__:
    from . import highplain, rules, vehicles
else:
    import highplain
    import rules
    import vehicles


ROOT = Path(__file__).resolve().parents[1]
MAP = Path("maps/highplain")
INDEPENDENT = Path("independent")
MISSION = {f"highplain_{role}.lua" for role in
           ("script", "orders", "industry", "general", "combat", "report")}


def checked(path):
    if path.is_symlink():
        raise ValueError(f"Unexpected symlink at {path}")
    if path.exists() and not path.is_dir() and not path.is_file():
        raise ValueError(f"Unexpected file type at {path}")
    return path


def walk(directory):
    for path in sorted(checked(directory).iterdir()):
        yield checked(path)
        if path.is_dir():
            yield from walk(path)


def copy_lua(source, target, required):
    files = {p.relative_to(source).as_posix(): p for p in walk(source) if p.is_file()}
    if not required <= files.keys():
        raise ValueError(f"Missing scripts in {source}: {sorted(required - files.keys())}")
    for name, path in files.items():
        if name not in required and (source.name != "lua" or path.suffix != ".lua"
                                     or name.lower() == "ruleinit.lua"):
            raise ValueError(f"Unexpected source {path}")
        dest = target / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, dest)


def runtime_scripts(source, out):
    copy_lua(source / "bin", out / "bin", {"start.lua"})
    copy_lua(source / "lua", out / "lua", {"SessionInit.lua", "simInit.lua", "dataInit.lua"})
    (out / "env").mkdir()
    (out / "units").mkdir()


def standalone(out, profile, pin):
    data = checked(profile).read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    if pin is not None and digest != pin.lower():
        raise ValueError("Registration profile SHA-256 mismatch")
    spec = json.loads(data)
    script = rules.render(spec)
    ids = {name.lower() for kind, name, fields in spec["entries"] if kind == "Unit"}
    missing = vehicles.ROLES.keys() - ids
    if missing:
        raise ValueError(f"Missing battlefield units: {sorted(missing)}")
    (out / "lua/RuleInit.lua").write_bytes(script.encode())
    for path in vehicles.generate(spec, out, {}):
        if path.parts[0] not in {"units", "env"}:
            raise ValueError(f"Unexpected mesh location {path}")
    return digest


def inventory(root, mount, allowed=None):
    files, dirs = {}, []
    base = checked(root / mount)
    if base.exists():
        for path in (base, *walk(base)):
            name = path.relative_to(root).as_posix()
            if path.is_dir():
                dirs.append(name)
            else:
                if allowed is not None and name not in allowed:
                    raise ValueError(f"Unexpected output: {name}")
                files[name] = hashlib.sha256(path.read_bytes()).hexdigest()
    return {"files": files, "directories": dirs}


def verify_inventory(root, stage, receipt, pin):
    record = json.loads(checked(receipt).read_bytes())
    digest = record.get("profile_sha256") if isinstance(record, dict) else None
    if not isinstance(digest, str) or not re.fullmatch("[a-f0-9]{64}", digest):
        raise ValueError(f"Invalid inventory {receipt}")
    if pin is not None and pin.lower() != digest:
        raise ValueError("Registration profile SHA-256 mismatch")
    current = inventory(root, INDEPENDENT, record.get("files", {}))
    if current | {"profile_sha256": digest} != record:
        raise ValueError(f"Inventory mismatch for {INDEPENDENT}")
    scripts = inventory(stage, INDEPENDENT)
    files = current["files"].copy()
    if not files.pop("independent/lua/RuleInit.lua", None):
        raise ValueError("Missing generated RuleInit.lua")
    for path, sha in scripts["files"].items():
        if files.pop(path, None) != sha:
            raise ValueError(f"Missing or modified output {path}")
    if not files or not all(re.fullmatch(r"independent/(units|env)/.+\.scm", name, re.I)
                            for name in files):
        raise ValueError("Expected only generated models alongside scripts")
    dirs = set(scripts["directories"])
    for path in files:
        dirs.update(d.as_posix() for d in Path(path).parents if d != Path("."))
    if set(current["directories"]) != dirs:
        raise ValueError("Independent directory mismatch")
    print("Verified independent files against the local inventory and scripts. "
          "Supply --profile to regenerate the catalog and models.")


def compare(root, mount, expected, receipt, verify):
    actual = inventory(root, mount, expected["files"])
    previous = {}
    if receipt.exists():
        previous = json.loads(receipt.read_bytes())
        if (not isinstance(previous, dict) or previous.keys() != expected.keys()
                or not isinstance(previous.get("files"), dict)
                or not isinstance(previous.get("directories"), list)):
            raise ValueError(f"Invalid inventory {receipt}")
    if verify and (actual["directories"] != expected["directories"] or previous != expected):
        raise ValueError(f"Inventory mismatch for {mount}")
    extras = set(actual["directories"]) - set(expected["directories"])
    if extras:
        raise ValueError(f"Unexpected output: {sorted(extras)}")
    changed = []
    for name, digest in expected["files"].items():
        found = actual["files"].get(name)
        if found != digest:
            if verify or (found and previous.get("files", {}).get(name) != found):
                raise ValueError(f"Missing or modified output {name}")
            changed.append(name)
    return changed


def prepare(output, profile=None, pin=None, map_only=False, verify=False, source=ROOT / "warfare"):
    checked(source)
    checked(output)
    checked(output / "maps")
    targets = {}
    with tempfile.TemporaryDirectory() as tmp:
        stage = Path(tmp)
        if not map_only:
            runtime_scripts(source, stage / INDEPENDENT)
            receipt = "highplain-independent.json"
            if verify and profile is None:
                verify_inventory(output, stage, output / receipt, pin)
            else:
                digest = standalone(stage / INDEPENDENT, profile or ROOT / ".local/registrations.json", pin)
                targets[INDEPENDENT] = (receipt, {"profile_sha256": digest})
        copy_lua(source / "mission", stage / MAP, MISSION)
        highplain.build(stage / MAP)
        targets[MAP] = ("highplain-map.json", {})

        updates = {}
        for mount, (name, metadata) in targets.items():
            expected = inventory(stage, mount) | metadata
            receipt = checked(output / name)
            changed = compare(output, mount, expected, receipt, verify)
            updates[receipt] = (expected, changed)
        if verify:
            return
        for receipt, (expected, changed) in updates.items():
            for directory in expected["directories"]:
                (output / directory).mkdir(exist_ok=True, parents=True)
            for name in changed:
                install(stage / name, output / name)
            record = stage / receipt.name
            record.write_text(json.dumps(expected, indent=2, sort_keys=True) + "\n", encoding="utf-8")
            install(record, receipt)


def install(source, dest):
    with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as tmp:
        with source.open("rb") as stream:
            shutil.copyfileobj(stream, tmp)
    Path(tmp.name).replace(dest)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / ".local")
    parser.add_argument("--profile", type=Path, help="Default: .local/registrations.json")
    parser.add_argument("--profile-sha256", help="Require this registration profile digest")
    parser.add_argument("--map-only", action="store_true")
    parser.add_argument("--verify", action="store_true", help="Rebuild in scratch and compare without installing")
    args = parser.parse_args()
    if args.map_only and (args.profile or args.profile_sha256):
        parser.error("--map-only does not accept a registration profile")
    try:
        prepare(args.output, args.profile, args.profile_sha256, args.map_only, args.verify)
    except (ValueError, TypeError, KeyError, OSError) as exc:
        parser.error(str(exc))
    print("Verified" if args.verify else "Prepared", args.output / MAP)
    if not args.map_only:
        print("Verified" if args.verify else "Prepared", args.output / INDEPENDENT)


if __name__ == "__main__":
    main()
