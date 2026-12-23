"""Build the shared Basin Duel skeletons and foot cycles from dimensions in map units.

Names and scale factors form the interface with the two commander controllers.
The moving feet leave the chassis, target points and emitter mounts stable.
"""

from pathlib import Path
from struct import pack
from math import cos, sin, pi

if __package__:
    from .rig import encode
else:
    from rig import encode


def gantry(aeon):
    scale = 0.018 if aeon else 0.105
    turret = "Turret" if aeon else "Arm_Barrel"
    foot = "Foot_B01" if aeon else "Foot"
    muzzle = "Turret_Muzzle" if aeon else "Arm_Muzzle"
    joints = []

    def joint(name, parent=-1, x=0, y=0, z=0):
        joints.append((name, parent, (x / scale, y / scale, z / scale)))
        return len(joints) - 1

    root = joint("Frame")
    cabin = joint("Torso", root, y=1.2)
    joint("Head", cabin, y=0.57)
    joint("Back_Upgrade" if aeon else "Back_Upgrade_B01", cabin, z=-0.4)
    if not aeon:
        joint("Back_Upgrade_Muzzle", cabin, y=0.5, z=-0.4)
    for side, d in [("Right_", -1), ("Left_", 1)]:
        joint(side + "Leg_B01", root, d * 0.22, 0.78)
        joint(side + "Leg_B02", root, d * 0.23, 0.42)
        joint(side + foot, root, d * 0.24, 0.12)
        joint(side + ("Exhaust" if aeon else "Footfall"), root, d * 0.24, 0.05)
        joint(side + "Arm_B01", cabin, d * 0.36, 0.28)
        joint(side + "Arm_B02", cabin, d * 0.44, 0.21)
        joint(side + "Upgrade", cabin, d * 0.45, 0.1)
        arm = joint(side + turret, cabin, d * 0.55, 0.2)
        joint(side + muzzle, arm, z=1.1)
        if not aeon:
            joint(side + "Upgrade_Muzzle", arm, z=1.25)
        if not aeon:
            joint(side + "Footfall01", root, d * 0.24, 0.02)
        if aeon and d < 0:
            joint("Right_Turret_Barrel", arm, z=0.8)
    return joints


def walk(aeon):
    name = "Foot_B01" if aeon else "Foot"
    tracks = [(n, org) for n, _, org in gantry(aeon) if n.endswith("_" + name)]
    labels = b"".join(n.encode("ascii") + b"\0" for n, _ in tracks)
    labels += bytes(-len(labels) % 4)
    count = 17
    scale = 0.018 if aeon else 0.105
    data = pack(
        "<4sIIf4I",
        b"ANIM",
        5,
        count,
        1.6,
        len(tracks),
        32,
        32 + len(labels),
        40 + len(labels),
    )
    data += labels + pack("<ii7f", -1, -1, 0, 0, 0, 1, 0, 0, 0)
    for i in range(count):
        data += pack("<fI", i * 0.1, 0)
        for j, (_, (x, y, z)) in enumerate(tracks):
            t = i * pi / 8 + j * pi
            data += pack(
                "<7f",
                x,
                y + 0.18 * max(0, sin(t)) / scale,
                z + 0.37 * cos(t) / scale,
                1,
                0,
                0,
                0,
            )
    return data


def fitter(aeon):
    """Compact engineer with named hit points and two folding emitter booms."""
    if aeon:
        anchors = ((2, 2), (2, -2), (-2, 2), (-2, -2))
        return [
            ("UAL0105", -1, (0, 0, 0)),
            *((f"Panel_{i:02d}", 0, (x, 0, z)) for i, (x, z) in enumerate(anchors, 1)),
            ("BoomA", 0, (-1, 0, 0)),
            ("BoomB", 0, (1, 0, 0)),
        ]
    return [
        ("UEL0105", -1, (0, 0, 0)),
        ("Turret", 0, (0, 4, 0)),
        ("Turret_Barrel", 1, (0, 1, 0)),
        ("Turret_Muzzle", 2, (0, 0, 5)),
        ("Exhaust_Left", 0, (-2, 1, -3)),
        ("Exhaust_Right", 0, (2, 1, -3)),
    ]


def unfold():
    labels = b"BoomA\0BoomB\0"
    data = pack("<4sIIf4I", b"ANIM", 5, 6, .5, 2, 32, 44, 52)
    data += labels + pack("<ii7f", -1, -1, 0, 0, 0, 1, 0, 0, 0)
    for frame in range(6):
        data += pack("<fI", frame * .1, 0)
        for side in (-1, 1):
            data += pack("<7f", side * (1 + frame * .45), frame * .3, 0, 1, 0, 0, 0)
    return data


def scout(aeon):
    """Kite pivots for a shared gun height of .31 and a .24 barrel."""
    root = "UAL0101" if aeon else "UEL0101"
    joints = [(root, -1, (0, 0, 0)), ("Turret", 0, (0, .31/.08, 0))]
    if not aeon:
        joints.append(("Turret_Barrel", 1, (0, .045/.08, .02/.08)))
    joints.append(("Turret_Muzzle", len(joints)-1, (0, 0, .24/.08)))
    return joints


if __name__ == "__main__":
    for i, name in enumerate(("uel0001", "ual0001")):
        folder = Path(__file__).resolve().parents[1] / "rigs/units" / name
        folder.mkdir(parents=True, exist_ok=True)
        (folder / (name + "_lod0.scm")).write_bytes(encode(gantry(i)))
        (folder / (name + ("_awalk.sca" if i else "_a001.sca"))).write_bytes(walk(i))
    for i, name in enumerate(("uel0105", "ual0105")):
        folder = Path(__file__).resolve().parents[1] / "rigs/units" / name
        folder.mkdir(parents=True, exist_ok=True)
        (folder / (name + "_lod0.scm")).write_bytes(encode(fitter(i)))
        if i:
            (folder / "ual0105_aopen01.sca").write_bytes(unfold())
    for i, name in enumerate(("uel0101", "ual0101")):
        folder = Path(__file__).resolve().parents[1] / "rigs/units" / name
        folder.mkdir(parents=True, exist_ok=True)
        (folder / (name + "_lod0.scm")).write_bytes(encode(scout(i)))
