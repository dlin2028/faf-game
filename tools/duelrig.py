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


def standard():
    """Functional target and firing locations for a stationary UEF commander.

    Tiny offsets and rotations in the firing chain affect the native gun
    controller's single-precision shot vectors. Keep the same independent
    foot cycle, auxiliary joints and joint indices as the Duel model.
    """
    joints = gantry(False)
    index = {name: i for i, (name, _, _) in enumerate(joints)}
    rotations = {}
    sockets = [
        (
            "Frame",
            -1,
            (0.0117891133, 11.117918, -0.0429433286),
            (0.99999994, 5.9604645e-8, 0, 0),
        ),
        (
            "Torso",
            "Frame",
            (0.00298372563, 1.36067104, 0.125432193),
            (1, 4.7683716e-7, 0, 0),
        ),
        (
            "Right_Arm_B01",
            "Torso",
            (-2.88228631, 4.90425777, 0.177684754),
            (0.99999994, 1.4305115e-6, -0.0002229214, -3.1889161e-10),
        ),
        (
            "Right_Arm_B02",
            "Right_Arm_B01",
            (-1.98703241, -1.66032505, -0.135374159),
            (1, -1.9947715e-6, -4.0531013e-6, -8.7430863e-8),
        ),
        (
            "Right_Arm_Barrel",
            "Right_Arm_B02",
            (-1.44429493, -3.54967403, -0.101863727),
            (1, 0, 0, 0),
        ),
        (
            "Right_Arm_Muzzle",
            "Right_Arm_Barrel",
            (0.00571107864, -0.00312137604, 8.68866062),
            (0.99999994, -2.3841861e-7, 0.0002269745, -5.4114945e-11),
        ),
        (
            "Right_Leg_B01",
            "Frame",
            (-2.1878593, 0.0305557251, 0.749077797),
            (1, 0, 0, 0),
        ),
        (
            "Left_Leg_B01",
            "Frame",
            (2.18799996, 0.0305557251, 0.749077797),
            (1, 0, 0, 0),
        ),
        ("Head", "Torso", (0, 5.5788393, 1.20547092), (1, 0, 0, 0)),
        ("Left_Arm_B01", "Torso", (2.88819051, 4.90425777, 0.177684844), (1, 0, 0, 0)),
    ]
    for name, parent, offset, rotation in sockets:
        joints[index[name]] = name, index[parent] if parent != -1 else -1, offset
        rotations[name] = rotation
    return encode(joints, rotations)


if __name__ == "__main__":
    model = (
        Path(__file__).resolve().parents[1]
        / "rigs/standard/units/uel0001/uel0001_lod0.scm"
    )
    model.parent.mkdir(parents=True, exist_ok=True)
    model.write_bytes(standard())
    for i, name in enumerate(("uel0001", "ual0001")):
        folder = Path(__file__).resolve().parents[1] / "rigs/units" / name
        folder.mkdir(parents=True, exist_ok=True)
        (folder / (name + "_lod0.scm")).write_bytes(encode(gantry(i)))
        (folder / (name + ("_awalk.sca" if i else "_a001.sca"))).write_bytes(walk(i))
