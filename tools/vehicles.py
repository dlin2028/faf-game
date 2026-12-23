"""Build original High Plain SCM models at the virtual paths in a local profile."""

import argparse
import json
import math
import re
import struct
import tempfile
from pathlib import Path


ROLES = {
    "uel0201": "tank", "uel0103": "artillery", "uel0104": "aa",
    "uel0101": "scout", "uel0105": "engineer", "uel0001": "commander",
    "uel0202": "heavy", "uea0101": "airscout", "uea0102": "fighter",
    "uea0103": "bomber", "uea0203": "gunship", "ueb0101": "landplant",
    "ueb0102": "airplant", "ueb1101": "power", "ueb1103": "mine",
    "ueb2101": "turret",
}


def shell(x, z, floor, width, depth, height, taper=.8, sweep=0, joint=0):
    """A chamfered plate with a smaller, optionally offset upper rim."""
    corners = [(-.35, -.5), (.35, -.5), (.5, -.35), (.5, .35),
               (.35, .5), (-.35, .5), (-.5, .35), (-.5, -.35)]
    bottom = [(x + u * width, floor, z + v * depth) for u, v in corners]
    top = [(x + u * width * taper, floor + height, z + v * depth * taper + sweep)
           for u, v in corners]
    yield joint, bottom
    yield joint, top[::-1]
    for i in range(len(bottom)):
        yield joint, [bottom[i-1], top[i-1], top[i], bottom[i]]


def design(role):
    if role in ("airscout", "fighter", "bomber", "gunship"):
        span, length, sweep = {
            "airscout": (7, 7, -2), "fighter": (10, 13, -4),
            "bomber": (17, 10, -2), "gunship": (12, 9, 1),
        }[role]
        yield from shell(0, 0, 0, 2, length, 1.6, .58, .6)
        yield from shell(0, 1, 1.4, 1.2, 3, .8, .5, -.6)
        for sign in (-1, 1):
            yield from shell(sign * span / 4, .3, .6, span/2, 3, .55, .85, sweep)
            yield from shell(sign * .7, -length * .36, 1, .38, 2, 1.6, .55, -.8)
            if role in ("gunship", "bomber"):
                yield from shell(sign * span / 3, -.6, .1, 1.4, 5, 1.3)
        return

    if role in ("landplant", "airplant", "mine", "power", "turret"):
        yield from shell(0, 0, 0, 10, 10, 1.2)
        if role in ("landplant", "airplant"):
            for sign in (-1, 1):
                yield from shell(sign*3.5, 0, 1, 2.5, 9, 3, .7, -1)
                yield from shell(sign*3.5, -3, 3, 1.5, 2, 4)
            if role == "landplant":
                yield from shell(0, -3, 5, 8, 2, 1.5)
            else:
                yield from shell(0, 1, 1.2, 5, 9, .7, 1, 1)
        elif role == "mine":
            yield from shell(0, 0, 1, 7, 7, 2, .45)
            yield from shell(0, 0, 3, 2, 2, 3, 1.5)
            yield from shell(0, 0, 5, 4, 4, 1)
        elif role == "power":
            for x in (-2, 2):
                for z in (-2, 2):
                    yield from shell(x, z, 1, 3.4, 3.4, 5 - z, .55)
        else:
            yield from shell(0, 0, 1, 6, 6, 5, .65)
            yield from shell(0, 0, 6, 5, 4, 2, joint=1)
            yield from shell(0, 3, 6.5, 1, 5, 1, joint=2)
        return

    width = {"scout": 4, "commander": 9, "heavy": 8}.get(role, 6)
    for sign in (-1, 1):
        yield from shell(sign * width*.4, 0, 0, width*.25, 8, 2.1)
    yield from shell(0, 0, .75, width*.85, 8.6, 2, .72, -.4)
    if role == "scout":
        yield from shell(0, -.6, 2.6, 2.1, 4, 1.5, .42, -1)
    elif role == "engineer":
        for sign in (-1, 1):
            yield from shell(sign * 1.6, 1, 2.4, 1, 6, 1.4, .7, 1.4)
            yield from shell(sign * 1.6, 4.6, 2, 1.5, 1.4, 2)
    else:
        yield from shell(0, -.8, 2.6, width*.66, 4, 2, .64, joint=1)
        if role == "commander":
            yield from shell(0, -1, 4.6, 3.4, 3.2, 4, .48, -.5, joint=1)
            yield from shell(0, -1, 8.6, 4, 1, .6, joint=1)
        if role == "aa":
            for sign in (-1, 1):
                yield from shell(sign * 1.6, 1.2, 3, 1.2, 3, 3.2, .64, 2, joint=2)
        else:
            reach = {"tank": 6, "heavy": 7, "artillery": 10, "commander": 5}[role]
            for x in ((-.9, .9) if role == "heavy" else (0,)):
                yield from shell(x, reach/2, 3.2, 1, reach, .8, .94, joint=2)


def difference(a, b):
    return tuple(x - y for x, y in zip(a, b))


def unit(v):
    length = math.hypot(*v)
    return tuple(x / length for x in v)


def cross(a, b):
    x, y, z = a
    u, v, w = b
    return y*w-z*v, z*u-x*w, x*v-y*u


def build(role, fields):
    faces = list(design(role))
    bounds = list(zip(*(point for _, face in faces for point in face)))
    scale = fields.get("Display.UniformScale", 1) or 1
    size = [(fields.get("Size" + axis, 1) or 1) / scale for axis in "XYZ"]
    if not all(math.isfinite(d) and d > 0 for d in size):
        raise ValueError("Invalid unit dimensions")
    factors = [d / (max(axis) - min(axis)) for d, axis in zip(size, bounds)]
    vertices = bytearray()
    indices = []
    gun = []
    for joint, face in faces:
        points = [tuple(x*s for x, s in zip(point, factors)) for point in face]
        if joint == 2:
            gun.extend(points)
        tangent = unit(difference(points[1], points[0]))
        normal = unit(cross(tangent, difference(points[-1], points[0])))
        bitangent = cross(normal, tangent)
        first = len(vertices) // 68
        for p in points:
            uv = tuple(.5 + sum(a*b for a,b in zip(p, v)) / (4*max(size))
                       for v in (tangent, bitangent))
            vertices.extend(struct.pack("<16fI", *p, *normal, *tangent, *bitangent,
                                        *uv, *uv, joint))
        for i in range(2, len(face)):
            indices.extend((first, first + i - 1, first + i))

    height = sum(p[1] for p in gun) / len(gun) if gun else size[1] / 2
    reach = max(p[2] for p in gun) if gun else size[2] / 2
    bones = [("Root", -1, (0, 0, 0)), ("Yaw", 0, (0, height, 0)),
             ("Pitch", 1, (0, height, 0)), ("Muzzle", 2, (0, height, reach))]
    for key, name in sorted(fields.items()):
        if re.fullmatch(r"AI\.TargetBones\.[1-9]\d*", key) and name:
            if "\0" in name:
                raise ValueError("Embedded NUL in target name")
            if not any(name.casefold() == b[0].casefold() for b in bones):
                bones.append((name, 0, (0, size[1]/2, 0)))

    names = bytearray()
    records = bytearray()
    for name, parent, pos in bones:
        x, y, z = pos
        local = difference(pos, bones[parent][2]) if parent >= 0 else pos
        records.extend(struct.pack("<23fIiII", 1,0,0,0, 0,1,0,0, 0,0,1,0,
                                   -x,-y,-z,1, *local, 1,0,0,0, len(names), parent, 0, 0))
        names.extend(name.encode("utf-8") + b"\0")

    info = b"High Plain\0"
    sections = [(b"NAME", names), (b"SKEL", records), (b"VTXL", vertices),
                (b"TRIS", struct.pack(f"<{len(indices)}H", *indices)), (b"INFO", info)]
    data = bytearray(48)
    offsets = {}
    for label, payload in sections:
        data.extend(b"X" * ((28 - len(data)) % 32))
        data.extend(label)
        offsets[label] = len(data)
        data.extend(payload)
    skinned = 1 + max(joint for joint, _ in faces)
    struct.pack_into("<4s11I", data, 0, b"MODL", 5, offsets[b"SKEL"], skinned,
                     offsets[b"VTXL"], 0, len(vertices)//68, offsets[b"TRIS"],
                     len(indices), offsets[b"INFO"], len(info), len(bones))
    return data


def mesh_paths(mesh_id, fields):
    source = fields.get("Source") or mesh_id
    levels = {int(match[1]) for key in fields
              if (match := re.fullmatch(r"LODs\.([1-9]\d*)\..+", key))}
    for level in sorted(levels or {1}):
        name = fields.get(f"LODs.{level}.MeshName")
        if not name:
            name = source.rsplit("_", 1)[0] + f"_lod{level-1}.scm"
        elif not name.startswith("/") and "/" in source:
            name = source.rsplit("/", 1)[0] + "/" + name
        parts = name.removeprefix("/").split("/")
        if (not all(re.fullmatch(r"[A-Za-z0-9_-][A-Za-z0-9_.-]*", s) for s in parts)
                or not parts[-1].lower().endswith(".scm")):
            raise ValueError(f"Invalid virtual mesh path {name!r}")
        yield Path(*parts)


def generate(profile, root, overrides):
    if profile.get("version") != 1:
        raise ValueError("Expected profile version 1")
    roles = {**ROLES, **overrides}
    rows = {"Unit": {}, "Mesh": {}}
    for cls, identifier, fields in profile["entries"]:
        if cls in rows and (cls == "Mesh" or identifier.lower() in roles):
            merged = {**profile["defaults"].get(cls, {}), **fields}
            rows[cls][identifier.lower()] = merged
    missing = overrides.keys() - rows["Unit"].keys()
    if missing:
        raise ValueError(f"Unknown units {sorted(missing)}")
    models = {}
    for identifier, fields in rows["Unit"].items():
        mesh = fields.get("Display.MeshBlueprint", "").lower()
        if not mesh or mesh not in rows["Mesh"]:
            raise ValueError(f"Unresolved mesh {mesh!r} for {identifier}")
        data = build(roles[identifier], fields)
        for path in mesh_paths(mesh, rows["Mesh"][mesh]):
            if models.setdefault(path, data) != data:
                raise ValueError(f"Conflicting models at {path}")
    if not models:
        raise ValueError("No units selected")

    root = root.resolve()
    for path in models:
        dest = root / path
        if any(p.is_symlink() for p in (dest, *dest.parents) if p.is_relative_to(root)):
            raise ValueError(f"Symlink in output path {path}")
        if not dest.resolve().is_relative_to(root):
            raise ValueError(f"Mesh outside output root {path}")
    for path, data in models.items():
        dest = root / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as output:
            output.write(data)
        Path(output.name).replace(dest)
    return sorted(models)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("profile", type=Path)
    parser.add_argument("root", type=Path)
    parser.add_argument("--role", action="append", default=[], metavar="ID=ROLE",
                        help="Assign an additional unit or change a role. Options include "
                             + ", ".join(sorted(ROLES.values())))
    args = parser.parse_args()
    overrides = {}
    for assignment in args.role:
        key, _, role = assignment.lower().partition("=")
        if not key or role not in ROLES.values():
            parser.error(f"Invalid role assignment {assignment}")
        overrides[key] = role
    try:
        paths = generate(json.loads(args.profile.read_text(encoding="utf-8")), args.root, overrides)
    except (KeyError, TypeError, ValueError, OSError) as exc:
        parser.error(str(exc))
    for path in paths:
        print(path.as_posix())


if __name__ == "__main__":
    main()
