"""Compile a reviewed, ordered registration profile into a standalone RuleInit.lua."""

import argparse
import json
import math
import re
from functools import lru_cache
from pathlib import Path


CLASSES = ("Mesh", "Projectile", "Prop", "Unit")
BATCH_SIZE = 32
OCCUPANCY = {"OC_LAND": 1, "OC_SEABED": 2, "OC_SUB": 4, "OC_WATER": 8,
             "OC_AIR": 16, "OC_ORBIT": 32, "OC_ANY": 255}
FLAGS = {"FPFLAG_None": 0, "FPFLAG_IgnoreStructures": 1}
ESCAPE = re.compile(r'["\\\x00-\x1f\x7f]')


def byte_mask(value, names):
    if isinstance(value, float) and value.is_integer():
        value = int(value)
    result = 0
    for token in str(value).split("|"):
        token = token.strip()
        result |= names[token] if token in names else int(token)
    if not 0 <= result <= 255:
        raise ValueError(f"mask outside byte range: {value!r}")
    return result


def footprint(fields):
    """SpecFootprints takes an integer Caps and assigns its own index."""
    spec = dict(fields)
    spec.pop("Index", None)
    if "OccupancyCaps" in spec:
        spec["Caps"] = spec.pop("OccupancyCaps")
    spec["Caps"] = byte_mask(spec["Caps"], OCCUPANCY)
    if "Flags" in spec:
        spec["Flags"] = byte_mask(spec["Flags"], FLAGS)
    return spec


@lru_cache(maxsize=4096)
def field_path(path):
    if not re.fullmatch(r"[A-Za-z_]\w*(?:\.(?:[A-Za-z_]\w*|[1-9][0-9]*))*", path, re.ASCII):
        raise ValueError(f"invalid field path {path!r}")
    return tuple(int(p) if p.isdecimal() else p for p in path.split("."))


def expand(defaults, changes):
    """Overlay flat fields first so null can remove a whole array element."""
    result = {}
    for path, value in (defaults | changes).items():
        if path in ("BlueprintId", "BlueprintOrdinal"):
            raise ValueError(f"{path} is assigned by the registration sequence")
        if value is None:
            continue
        if not isinstance(value, (str, bool, int, float)):
            raise ValueError(f"expected a scalar at {path}")
        # Native enum fields accept names, decimal masks and combinations directly.
        # The two footprint masks are reflected as unsigned bytes instead.
        if path.endswith((".OccupancyCaps", ".Flags")):
            value = byte_mask(value, FLAGS if path.endswith(".Flags") else OCCUPANCY)
        parts = field_path(path)
        if parts[0] == "Weapon" and parts[-1] == "MaxHeightDiff" and value in (
            math.inf, "inf", "Infinity"
        ):
            continue
        target = result
        for key in parts[:-1]:
            target = target.setdefault(key, {})
            if not isinstance(target, dict):
                raise ValueError(f"conflicting fields at {path}")
        if parts[-1] in target:
            raise ValueError(f"conflicting fields at {path}")
        target[parts[-1]] = value
    return result


def lua(value):
    """Use Lua decimal escapes, including for embedded newlines and backslashes."""
    if isinstance(value, str):
        return '"' + ESCAPE.sub(lambda m: "\\%03d" % ord(m[0]), value) + '"'
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)) and math.isfinite(value):
        return str(value)
    if isinstance(value, dict):
        if any(isinstance(k, int) for k in value):
            indices = range(1, len(value) + 1)
            if any(i not in value for i in indices):
                raise ValueError("array indices must start at 1 and have no gaps")
            items = (lua(value[i]) for i in indices)
        else:
            items = ("[" + lua(key) + "]=" + lua(item) for key, item in value.items())
        return "{" + ",".join(items) + "}"
    raise ValueError(f"unsupported value {value!r}")


def render(profile):
    if not isinstance(profile, dict) or profile.get("version") != 1:
        raise ValueError("expected a version 1 registration profile")
    defaults = profile["defaults"]
    entries = profile["entries"]
    if not entries or not isinstance(entries, list):
        raise ValueError("expected an ordered list of registrations")
    if not isinstance(defaults, dict) or any(kind not in CLASSES for kind in defaults):
        raise ValueError("expected defaults by blueprint class")
    shapes = (lua(footprint(item)) for item in profile.get("footprints", []))
    lines = ["SpecFootprints{" + ",".join(shapes) + "}"]
    for index, (kind, name, changes) in enumerate(entries):
        if kind not in CLASSES or not isinstance(name, str) or not name:
            raise ValueError(f"invalid registration at entry {index + 1}")
        # Bound the constants per Lua function even for large catalogs.
        if index % BATCH_SIZE == 0:
            lines.append("do local function register()")
        try:
            fields = expand(defaults.get(kind, {}), changes)
            fields["BlueprintId"] = name
            lines.append("Register" + kind + "Blueprint" + lua(fields))
        except ValueError as exc:
            raise ValueError(f"entry {index + 1} ({kind} {name}): {exc}") from exc
        if (index + 1) % BATCH_SIZE == 0 or index == len(entries) - 1:
            lines.append("end register() end")
    return "\n".join(lines) + "\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("profile", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    try:
        spec = json.loads(args.profile.read_text(encoding="utf-8"))
        args.output.write_text(render(spec), encoding="utf-8")
    except (KeyError, ValueError, TypeError, OSError) as error:
        parser.error(str(error))
