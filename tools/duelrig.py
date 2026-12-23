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


def quick_step():
    """A short alternating stride with no keys on the upper body."""
    labels = b"Leg_Right_B03\0Leg_Left_B03\0"
    labels += bytes(-len(labels) % 4)
    data = pack("<4sIIf4I", b"ANIM", 5, 9, .8, 2, 32, 32+len(labels), 40+len(labels))
    data += labels + pack("<ii7f", -1, -1, 0, 0, 0, 1, 0, 0, 0)
    for i in range(9):
        phase = i*pi/4
        data += pack("<fI", i/10, 0)
        for side in (1, -1):
            lift = .65 * max(0, side*sin(phase))
            data += pack("<7f", 0, lift-1, side*cos(phase), 1, 0, 0, 0)
    return data


def standard(aeon=False):
    """Functional target and firing locations for a stationary commander.

    Tiny offsets and rotations in the firing chain affect the native gun
    controller's single-precision shot vectors. Keep the same independent
    foot cycle and auxiliary joints as the Duel model.
    """
    joints = gantry(aeon)
    if aeon:
        # Orient the barrel independently of the right shoulder. The
        # emitter now follows the barrel and must come after it.
        barrel = next(j for j in joints if j[0] == "Right_Turret_Barrel")
        joints.remove(barrel)
        joints.insert(
            next(i for i, j in enumerate(joints) if j[0] == "Right_Turret_Muzzle"),
            barrel,
        )
    index = {name: i for i, (name, _, _) in enumerate(joints)}
    rotations = {}
    sockets = aeon_sockets() if aeon else uef_sockets()
    for name, parent, offset, rotation in sockets:
        joints[index[name]] = name, index[parent] if parent != -1 else -1, offset
        rotations[name] = rotation
    return encode(joints, rotations)


def uef_sockets():
    return [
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
        # The construction controller hands its last bearing to the gun.
        (
            "Left_Arm_B01",
            "Torso",
            (2.88819051, 4.90425777, 0.177684844),
            (0.99999994, 1.19209301e-6, -0.000222921401, -2.65743011e-10),
        ),
        (
            "Left_Arm_B02",
            "Left_Arm_B01",
            (1.97476435, -1.660326, -0.137141347),
            (1, -1.99477154e-6, -4.05310129e-6, -8.74308625e-8),
        ),
        (
            "Left_Arm_Barrel",
            "Left_Arm_B02",
            (1.44420242, -3.54967499, -0.1031745),
            (1, 0, 0, 0),
        ),
        (
            "Left_Arm_Muzzle",
            "Left_Arm_Barrel",
            (0.00355529785, -0.00286197662, 8.68889999),
            (0.99999994, 2.38418579e-7, 0.000226736083, -3.7800596e-11),
        ),
    ]


def aeon_sockets():
    return [
        (
            "Left_Arm_B02",
            "Left_Arm_B01",
            (4.49999809, -2.49999237, -1.43051147e-6),
            (0.99619472, 0, 0, 0.0871557295),
        ),
        (
            "Left_Turret",
            "Left_Arm_B02",
            (-1.90734863e-5, -15.9999847, 0.999999285),
            (0.99619472, -5.69636818e-8, -4.98367658e-9, -0.0871557444),
        ),
        (
            "Left_Turret_Muzzle",
            "Left_Turret",
            (-0.000345230103, -0.000114440918, 30.9999847),
            (1, -7.74860496e-7, 0, 0),
        ),
        ("Frame", -1, (0, 60.4870605, 0), (0.99999994, 2**-24, 0, 0)),
        (
            "Torso",
            "Frame",
            (-4.37113137e-8, 5.00000763, -0.999992073),
            (1, 7.15255737e-7, 0, 0),
        ),
        ("Head", "Torso", (-4.37114061e-8, 31, -0.499998212), (1, 0, 0, 0)),
        (
            "Left_Leg_B01",
            "Frame",
            (7.49999857, 7.62939453e-6, 0.500007629),
            (1, 0, 0, 0),
        ),
        (
            "Right_Leg_B01",
            "Frame",
            (-7.50000048, 7.62939453e-6, 0.500007629),
            (1, 0, 0, 0),
        ),
        ("Left_Arm_B01", "Torso", (14.6125088, 24.4999924, -3.07670021), (1, 0, 0, 0)),
        ("Right_Arm_B01", "Torso", (-14.499999, 24.4999924, -2.99999619), (1, 0, 0, 0)),
        (
            "Right_Arm_B02",
            "Right_Arm_B01",
            (-4.49999905, -2.49999237, -1.43051147e-6),
            (0.99619472, 0, 0, -0.0871557444),
        ),
        (
            "Right_Turret",
            "Right_Arm_B02",
            (-1.14440918e-5, -15.9999619, 0.999999285),
            (0.99619472, -6.20587812e-8, 5.42943912e-9, 0.0871557295),
        ),
        (
            "Right_Turret_Barrel",
            "Right_Turret",
            (3.81469727e-6, -0.000144958496, 25.0000076),
            (1, 0, -1.77638394e-15, 0),
        ),
        (
            "Right_Turret_Muzzle",
            "Right_Turret_Barrel",
            (0.000364303589, 3.05175781e-5, 21.9999752),
            (1, -7.74860325e-7, -1.77634985e-15, 1.37642299e-21),
        ),
    ]


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1] / "rigs"
    (root.parent / "maps/march/uel0106.sca").write_bytes(quick_step())
    for i, name in enumerate(("uel0001", "ual0001")):
        model = root / "standard/units" / name / (name + "_lod0.scm")
        model.parent.mkdir(parents=True, exist_ok=True)
        model.write_bytes(standard(i))
        folder = root / "units" / name
        folder.mkdir(parents=True, exist_ok=True)
        (folder / (name + "_lod0.scm")).write_bytes(encode(gantry(i)))
        (root.parent / "maps/march" / (name + ".sca")).write_bytes(walk(i))
        (folder / (name + ("_awalk.sca" if i else "_a001.sca"))).write_bytes(walk(i))
