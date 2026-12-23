"""Generate original armored vehicles, buildings and simulation attachments in SCM v5."""

import math
import struct

IDENTITY = (1, 0, 0, 0)
# The physics engine composes rotations in Q32.32 before applying the
# display scale. The order matters even when the angles are nearly zero.
# The coefficients below were fitted to the simulation's aiming frames,
# pivot displacement and launch origin for the surface weapon. No vertex,
# texture, animation or model file from another game is an input.
Q = 1 << 32


def fixed(*values):
    return tuple(v / Q for v in values)


def split(position):
    """Preserve a Q32.32 offset using a pair of float32 translations."""
    anchor = struct.unpack("<3f", struct.pack("<3f", *position))
    return anchor, tuple(x - y for x, y in zip(position, anchor))


def rig():
    # The pivot is fixed to the hull. Split its displacement between
    # two anchors to preserve the low bits in single precision storage.
    pivot = fixed(63448860, 53595131840, 354287670)
    anchor, trim = split(pivot)
    joints = [
        ("Chassis", (0, 0, 0), IDENTITY),
        ("Column", anchor, IDENTITY),
        ("Bearing", trim, fixed(Q - 256, 256, 0, 0)),
        ("Pivot", (0, 0, 0), fixed(Q, 2048, 0, 0)),
        (
            "Boom",
            fixed(-12379325440, 21063626752, 763150208),
            fixed(Q - 256, 6144, -957440, -1),
        ),
        (
            "Coupling",
            fixed(-8534239232, -7131041792, -581427584),
            fixed(Q, -8567, -17408, -376),
        ),
        ("Cradle", fixed(-6203199488, -15245733888, -437501376), IDENTITY),
        ("Nozzle", fixed(24528896, -13406208, 37317513216), IDENTITY),
    ]

    # Target points are tested with both hulls at yaw zero. The engine
    # chooses a receiver per attacker and multiplies by the display scale.
    # Keep the six independent from the manipulator on the firing arm.
    values = (
        (6662130, 8143386155, 580836011),
        (-1293167041, 7839169564, 117333348),
        (1309153926, 7839169564, 117333389),
        (6662130, 5627488842, 37200205),
        (992042324, 5027644620, 318446568),
        (-981345779, 5027644620, 318446568),
    )
    for index, offsets in enumerate(values):
        pos = fixed(*(-(-value * Q // round(0.105 * Q)) for value in offsets))
        coarse, fine = split(pos)
        joints.extend(
            [
                (f"Bracket{index}", coarse, IDENTITY),
                (f"Receiver{index}", fine, IDENTITY),
            ]
        )
    return joints


def courier():
    # The point measured by GetCurrentTargetPos is distinct from the
    # centre of the collision volume, even when the unit is stationary.
    anchor, trim = split(fixed(0, 939151850, -329374729))
    joints = [
        ("Chassis", (0, 0, 0), IDENTITY),
        ("Cab", anchor, IDENTITY),
        ("Receiver", trim, IDENTITY),
    ]

    def body(box):
        box("Chassis", (0, 0.12, 0), (0.54, 0.19, 0.62), 0)
        for x in (-0.29, 0.29):
            box("Chassis", (x, 0.1, 0), (0.12, 0.2, 0.54), 5)
            box("Chassis", (x, 0.22, 0), (0.14, 0.07, 0.52), 3)
            for z in (-0.19, 0.19):
                box("Chassis", (x, 0.27, z), (0.11, 0.04, 0.09), 6)
        box("Cab", (0, 0.34, -0.075), (0.28, 0.04, 0.27), 3)
        box("Cab", (0, 0.285, 0.1), (0.25, 0.05, 0.055), 6)
        for x in (-0.14, 0.14):
            box("Cab", (x, 0.21, 0.21), (0.075, 0.085, 0.24), 4)
        box("Cab", (0, 0.255, -0.075), (0.34, 0.14, 0.33))
        box("Cab", (0, 0.24, 0.17), (0.15, 0.1, 0.2))

    return model(joints, body)


def tower():
    # The base of the radio mast is also an attachment for a simulation
    # indicator. Measure that point with the structure facing due north.
    coarse, trim = split(fixed(-867, 0, 1362364212))
    joints = [
        ("Base", (0, 0, 0), IDENTITY),
        ("Pad", coarse, IDENTITY),
        ("Antenna", trim, IDENTITY),
    ]

    def body(box):
        box("Base", (0, 0.3, 0), (3.6, 0.6, 3.6))
        box("Base", (0, 1.0, -0.7), (2.6, 0.8, 1.3))
        box("Antenna", (0, 1.5, 0.32), (0.5, 2.4, 0.5))
        box("Antenna", (0, 2.4, 0.32), (1.8, 0.25, 0.9))

    return model(joints, body)


def crawler():
    return model(rig(), draw_crawler)


def draw_crawler(box):
    for x in (-3.6, 3.6):
        box("Chassis", (x, 1.55, 0), (2.65, 3.1, 7.9), 5)
        for j in range(-4, 5):
            box("Chassis", (x, 3.05, j * 0.85), (2.68, 0.4, 0.78), 0)
        box("Chassis", (x, 3.6, 0), (2.6, 0.9, 6.1), 3)
        box("Chassis", (x, 2.6, 4.0), (2.1, 0.5, 0.22), 6)
    box("Chassis", (0, 3.5, 0), (5.4, 3.8, 5.8), 0)
    box("Chassis", (0, 5.6, -1), (6, 1, 5.6), 2)
    box("Chassis", (0, 7.8, -0.7), (4.6, 4, 3.8), 5)
    for y in (6.8, 7.8, 8.8):
        box("Chassis", (0, y, -0.1), (4.9, 0.48, 4.3), 4)
    box("Pivot", (0, 12.5, 0), (10, 4.8, 5.3), 0)
    box("Pivot", (1.9, 14.5, 0), (6.6, 4.2, 5.7), 3)
    box("Pivot", (1.9, 15.4, 2.9), (5.6, 1.2, 0.6), 5)
    box("Pivot", (1.9, 15.4, 3.25), (4.0, 0.45, 0.12), 6)
    box("Pivot", (2, 16.8, -0.4), (5.8, 0.85, 5.2), 2)
    box("Pivot", (3.9, 18, -2.4), (0.3, 4, 0.3), 5)
    box("Pivot", (3.9, 20, -2.4), (0.4, 0.45, 0.4), 4)
    box("Cradle", (-6.6, 12.8, 0), (3.8, 5.4, 5.8), 3)
    box("Cradle", (-6.6, 15.75, -0.2), (3.9, 0.7, 4.9), 2)
    box("Cradle", (-6.6, 12.8, 5.3), (1.6, 1.6, 7.5), 5)
    for z in (3.8, 4.8, 5.8):
        box("Cradle", (-6.6, 12.8, z), (2.1, 2.1, 0.65), 4)
    box("Nozzle", (-6.6, 12.8, 8.3), (2.5, 2.5, 1.55), 0)
    box("Nozzle", (-6.6, 12.8, 9.1), (1.65, 1.65, 0.1), 6)


def cross(a, b):
    x, y, z = a
    i, j, k = b
    return y * k - z * j, z * i - x * k, x * j - y * i


def unit_vector(v):
    length = math.hypot(*v)
    return tuple(x / length for x in v)


def orient(axis):
    """Aim the local Y axis along a strut, axle or barrel."""
    up = unit_vector(axis)
    ref = (0, 0, 1) if abs(up[1]) > 0.95 else (0, 1, 0)
    right = unit_vector(cross(up, ref))
    rows = tuple(zip(right, up, cross(right, up)))

    def rotate(p):
        x, y, z = p
        return tuple(x * a + y * b + z * c for a, b, c in rows)

    return rotate


def rest_positions(joints, parents, scale):
    """Place the visible parts in model space from the same hinges as the gun.

    This is for the renderer only. The simulation poses the joint hierarchy
    independently at full fixed-point precision.
    """
    poses = {}
    last = None
    for label, position, rotation in joints:
        path = [(position, rotation)] + poses.get(parents.get(label, last), [])
        poses[label] = path
        last = label

    def point(path):
        v = (0, 0, 0)
        for p, (w, *q) in path:
            t = tuple(2 * x for x in cross(q, v))
            v = tuple(a + b + w * c + d for a, b, c, d in zip(p, v, t, cross(q, t)))
        return tuple(x * scale for x in v)

    return {k: point(v) for k, v in poses.items()}


def model(joints, draw, parents=None):
    attachment = {name: index for index, (name, _, _) in enumerate(joints)}
    parents = parents or {}
    vertices = bytearray()
    triangles = []

    def box(joint, center, dimensions, skin=1, axis=None, sides=None, taper=1):
        # Extrude a clipped octagon. A second, inset top ring gives the
        # shoulder its own normal and keeps the roof free of stretch.
        x, y, z = center
        turn = orient(axis) if axis else None
        w, h, d = (v * 0.5 for v in dimensions)
        cut = min(w, d) * (0.33 if skin in (0, 2, 3) else 0.16)
        inset = min(h * 0.5, cut * 0.65)

        def ring(pad, level):
            factor = 1 + (taper - 1) * (level - y + h) / (2 * h)
            a, b = w * factor - pad, d * factor - pad
            if sides:
                step = math.tau / sides
                return [
                    (x + a * math.cos(i * step), level, z + b * math.sin(i * step))
                    for i in range(sides)
                ]
            c = cut * factor - pad * 0.5
            return [
                (x + u, level, z + v)
                for u, v in [
                    (-a + c, -b),
                    (a - c, -b),
                    (a, -b + c),
                    (a, b - c),
                    (a - c, b),
                    (-a + c, b),
                    (-a, b - c),
                    (-a, -b + c),
                ]
            ]

        def face(points, normal, tangent, uv):
            first = len(vertices) // 68
            if turn:
                normal, tangent = turn(normal), turn(tangent)
            bitangent = cross(normal, tangent)
            for pos, (u, v) in zip(points, uv):
                if turn:
                    offset = turn((pos[0] - x, pos[1] - y, pos[2] - z))
                    pos = (x + offset[0], y + offset[1], z + offset[2])
                coords = (
                    (skin % 4 + 0.03 + u * 0.94) / 4,
                    (skin // 4 + 0.03 + v * 0.94) / 2,
                )
                vertices.extend(
                    struct.pack(
                        "<16f4B",
                        *pos,
                        *normal,
                        *tangent,
                        *bitangent,
                        *coords,
                        *coords,
                        attachment[joint],
                        0,
                        0,
                        0,
                    )
                )
            for i in range(1, len(points) - 1):
                triangles.extend((first, first + i, first + i + 1))

        bottom = ring(0, y - h)
        bevel = ring(0, y + h - inset)
        roof = ring(inset, y + h)
        for i in range(len(bottom)):
            j = (i + 1) % len(bottom)
            a, b = bottom[i], bottom[j]
            dx, dz = b[0] - a[0], b[2] - a[2]
            length = math.hypot(dx, dz)
            nx, nz = dz / length, -dx / length
            for low, high in ((bottom, bevel), (bevel, roof)):
                rise = high[i][1] - low[i][1]
                shift = (low[i][0] - high[i][0]) * nx + (low[i][2] - high[i][2]) * nz
                size = math.hypot(rise, shift)
                face(
                    [low[j], low[i], high[i], high[j]],
                    (nx * rise / size, shift / size, nz * rise / size),
                    (-dx / length, 0, -dz / length),
                    [(0, 0), (1, 0), (1, 1), (0, 1)],
                )
        for level, points in ((-1, bottom), (1, roof[::-1])):
            face(
                points,
                (0, level, 0),
                (1, 0, 0),
                [
                    (0.5 + (a - x) / 2 / w, 0.5 - level * (b - z) / 2 / d)
                    for a, _, b in points
                ],
            )

    draw(box)

    records = bytearray()
    names = bytearray()
    start = 48 + len(joints) * 108
    # RTS Core composes the local rest transforms and ignores the legacy
    # inverse matrix. Receiver brackets attach directly to the chassis.
    identity = [int(i % 5 == 0) for i in range(16)]
    for index, (name, position, rotation) in enumerate(joints):
        parent = 0 if name.startswith("Bracket") else index - 1
        if name in parents:
            parent = attachment[parents[name]]
            if parent >= index:
                raise ValueError(f"expected parent before {name}")
        records.extend(
            struct.pack(
                "<23f4i",
                *identity,
                *position,
                *rotation,
                start + len(names),
                parent,
                0,
                0,
            )
        )
        names.extend(name.encode("ascii") + b"\0")
    names.extend(bytes(-len(names) % 4))
    vertex_offset = start + len(names)
    header = struct.pack(
        "<4s11i",
        b"MODL",
        5,
        48,
        len(joints),
        vertex_offset,
        0,
        len(vertices) // 68,
        vertex_offset + len(vertices),
        len(triangles),
        0,
        0,
        len(joints),
    )
    return (
        header
        + records
        + names
        + vertices
        + struct.pack(f"<{len(triangles)}H", *triangles)
    )


def factory(air):
    # The fabrication pad supports a worker above the floor. Its height
    # and horizontal offset come from observed production positions.
    location = fixed(0, 4080328221, 30) if air else fixed(0, 2107719849, 1437525757)
    block, trim = split(location)
    joints = [
        ("Slab", (0, 0, 0), IDENTITY),
        ("Support", block, IDENTITY),
        ("Deck", trim, IDENTITY),
    ]
    if air:
        joints.append(("Hoist", fixed(0, -109286, 183), IDENTITY))

    def draw(box):
        height = location[1]
        pad = "Hoist" if air else "Deck"
        box("Slab", (0, 0.09, 0), (4.7, 0.18, 4.7), 5)
        box("Support", (0, height / 2, 0), (3.7, height, 3.8), 0)
        box(pad, (0, height - 0.05, 0), (3.36, 0.12, 3.6), 7)
        box(pad, (0, height + 0.02, 0), (3, 0.08, 3.31), 1)
        for n in range(-3, 4):
            box(pad, (n * 0.36, height + 0.08, 0), (0.29, 0.06, 3.02), 0)
        for sign in (-1, 1):
            side = 1.87 * sign
            box("Slab", (side, 0.44, 0), (0.86, 0.78, 4.32), 3)
            box("Slab", (side, 0.88, 0), (0.73, 0.16, 3.82), 2)
            for z in (-1.62, 1.62):
                box("Slab", (side, 0.9, z), (0.82, 1.75, 0.8), 0)
                box("Slab", (side, 1.75, z), (0.89, 0.24, 0.92), 3)
                box("Slab", (side, 1.89, z), (0.56, 0.12, 0.56), 6)
            for n in range(-3, 4):
                box("Slab", (side, 1, n * 0.31), (0.58, 0.13, 0.22), 5)
            box("Slab", (side * 0.78, 1.19, -1.6), (0.53, 2.31, 0.6), 1)
            box("Slab", (side * 0.78, 2.33, -1.6), (0.6, 0.19, 0.73), 4)
            box("Slab", (side * 0.58, 2.51, -1.6), (0.96, 0.23, 0.42), 3)
            box("Slab", (side * 0.45, 2.21, -1.6), (0.22, 0.44, 0.26), 6)
            for n in range(4):
                box(
                    "Slab",
                    (sign * 0.7, height * 0.76 - n * height * 0.165, 1.82 + n * 0.21),
                    (1.35, 0.18, 0.29),
                    1,
                )
        box("Slab", (0, 2.09, -1.64), (3.35, 0.51, 0.6), 5)
        box("Slab", (0, 2.22, -1.32), (2.44, 0.13, 0.12), 6)
        box("Slab", (0, 2.48, -1.64), (0.91, 0.39, 0.82), 3)

    return model(joints, draw)


def machine(name):
    joints = [("Base", (0, 0, 0), IDENTITY)]
    armed = name in ("ranger", "bastion")
    if armed:
        h = 1.1 if name == "bastion" else 0.58
        joints.extend(
            [
                ("Swivel", (0, h, 0), IDENTITY),
                ("Breech", (0, 0, 0), IDENTITY),
                ("Port", (0, 0, 0.88), IDENTITY),
            ]
        )

    def draw(box):
        def slab(y, w, h, d, m):
            box("Base", (0, y, 0), (w, h, d), m)

        if name == "dart":
            # Re-entry vehicle with a white nose and split stabilisers.
            for z, length, span, mat in [
                (0.82, 0.24, 0.11, 4),
                (0.63, 0.17, 0.19, 2),
                (0.26, 0.58, 0.24, 0),
                (-0.10, 0.14, 0.26, 4),
                (-0.43, 0.52, 0.24, 1),
                (-0.74, 0.12, 0.2, 7),
                (-0.86, 0.13, 0.15, 6),
            ]:
                box("Base", (0, 0, z), (span, span, length), mat)
            for side in (-1, 1):
                box("Base", (side * 0.18, 0, -0.58), (0.14, 0.045, 0.4), 2)
                box("Base", (0, side * 0.18, -0.58), (0.045, 0.14, 0.4), 2)
            return
        if name == "pulse":
            slab(0, 0.074, 0.074, 0.63, 6)
            slab(0, 0.09, 0.09, 0.16, 4)
            return
        if name == "debris":
            slab(0.08, 0.5, 0.16, 0.42, 0)
            box("Base", (0.1, 0.19, 0.04), (0.17, 0.12, 0.28), 7)
            return
        if armed:
            if name == "bastion":
                slab(0.1, 1.9, 0.2, 1.9, 0)
                slab(0.27, 1.55, 0.16, 1.55, 7)
                slab(0.57, 1.23, 0.49, 1.23, 3)
                slab(0.86, 0.95, 0.17, 0.95, 5)
            else:
                for x in (-0.43, 0.43):
                    box("Base", (x, 0.18, 0), (0.27, 0.36, 1.32), 5)
                    box("Base", (x, 0.36, 0), (0.29, 0.1, 1.21), 3)
                    for z in (-0.5, 0.5):
                        box("Base", (x, 0.33, z), (0.21, 0.13, 0.12), 6 if z > 0 else 4)
                slab(0.26, 0.79, 0.33, 1.15, 1)
                slab(0.43, 0.71, 0.11, 0.94, 0)
            box("Swivel", (0, h, -0.07), (0.76, 0.36, 0.72), 3)
            box("Swivel", (0, h + 0.21, -0.10), (0.6, 0.08, 0.51), 2)
            for x in (-0.22, 0.22):
                box("Breech", (x, h, 0.50), (0.13, 0.15, 0.79), 5)
                box("Breech", (x, h, 0.81), (0.16, 0.19, 0.18), 4)
            box("Swivel", (0, h + 0.07, 0.30), (0.16, 0.1, 0.03), 6)
            return
        slab(0.075, 1.42, 0.15, 1.42, 5)
        slab(0.165, 1.32, 0.06, 1.32, 3)
        if name == "dynamo":
            slab(0.53, 0.56, 0.73, 0.62, 6)
            for x in (-0.45, 0.45):
                box("Base", (x, 0.51, 0), (0.33, 0.67, 1.08), 0)
                for z in (-0.43, -0.215, 0, 0.215, 0.43):
                    box("Base", (x, 0.62, z), (0.38, 0.56, 0.12), 1)
            slab(0.965, 1.18, 0.14, 0.87, 3)
            slab(1.08, 0.87, 0.12, 0.59, 5)
            slab(1.15, 0.08, 0.05, 0.47, 4)
        elif name == "mill":
            slab(0.48, 0.74, 0.65, 0.74, 0)
            for i in range(4):
                slab(0.34 + i * 0.16, 0.82, 0.06, 0.82, 4)
            slab(0.97, 1.02, 0.24, 1.02, 3)
            slab(1.18, 0.74, 0.18, 0.74, 2)
            slab(1.31, 0.43, 0.1, 0.43, 6)
        else:
            for a in (-0.31, 0.31):
                for b in (-0.31, 0.31):
                    box(
                        "Base",
                        (a, 0.68, b),
                        (0.53, 1, 0.53),
                        3 if name == "cell" else 4,
                    )
                    box("Base", (a, 1.21, b), (0.42, 0.1, 0.42), 5)

    return model(joints, draw)


SCALES = {"kite": 0.08, "rook": 0.0625, "anvil": 0.07, "cairn": 0.065}


def battery(name):
    """Kiln traverse platform and gun drives, in mesh space before unit scaling.

    These are mechanical measurements from the supplied game installation.
    Preserve the fixed-point values through the small deck and bearing cants.
    Both affect the aiming solver, including on a level surface.
    """
    pivot, cant = {
        "kite": ((-76, 13046278777, -3756552043), IDENTITY),
        "rook": ((-105, 20146442122, 707258524), fixed(4293659392, 105984504, 0, 0)),
        "anvil": ((-48, 17598546047, -12906953835), fixed(Q, 1024, 0, 0)),
        "cairn": ((207, 13829505553, -3137227239), fixed(Q, 1024, 0, 0)),
    }[name]
    anchor, trim = split(fixed(*pivot))
    joints = [
        ("Base", (0, 0, 0), IDENTITY),
        ("Plinth", anchor, IDENTITY),
        ("Race", trim, fixed(Q - 256, 362, 0, 0)),
        ("Swivel", (0, 0, 0), cant),
    ]
    parents = {}

    def pin(label, offset, rotation=IDENTITY):
        joints.append((label, fixed(*offset), rotation))

    if name == "rook":
        # Two independently elevated guns. Each yoke determines the
        # barrel's stowed pitch and how the drive follows a turning target.
        pin(
            "Yoke",
            (6710995456, 5641851392, 1197802368),
            fixed(2867199744, 3171351040, 213958816, 350236000),
        )
        pin(
            "Breech",
            (249474528, -215650512, 7080974848),
            fixed(3846925056, -1901809920, -62739632, -164602192),
        )
        pin("Port", (237493792, 207321520, 13557089280))
        parents["Yoke2"] = "Swivel"
        pin(
            "Yoke2",
            (-6712982016, 5641851392, 1197802368),
            fixed(2760556544, 3248913920, -394360224, -339280352),
        )
        pin(
            "Breech2",
            (-249478944, -215650640, 7080964608),
            fixed(3774564352, -1983024640, 504427712, 112132200),
        )
        pin("Port2", (-227853312, 206835120, 13551216640))
    elif name == "kite":
        pin("Breech", (76, 2157858560, 1942003200))
        pin("Port", (0, -222899264, 9172911104))
    elif name == "anvil":
        pin("Breech", (-470858336, -1402017152, 12103391232))
        pin("Port", (44762936, 6037998, 25074323456))
    else:
        # The sleeve and extension travel together, but each contributes
        # one rounded displacement to the high arc launch point.
        pin("Breech", (-916, 5839393280, 6970447360))
        pin("Sleeve", (783, 604, 19293796352))
        pin("Port", (-43, -705328, 14440795136))
    return joints, parents


def transport(name, calibration=None):
    """Kiln reconnaissance, interception, armor and indirect fire vehicles."""
    width, length, deck, bore = {
        "kite": (0.36, 0.64, 0.18, 0.035),
        "rook": (0.56, 0.62, 0.18, 0.049),
        "anvil": (0.71, 0.92, 0.21, 0.075),
        "cairn": (0.48, 0.82, 0.168, 0.11),
    }[name]
    scale = SCALES[name]
    joints, parents = battery(name) if calibration is None else calibration
    pins = rest_positions(joints, parents, scale)
    _, height, ring = pins["Swivel"]
    scout, runner, mortar = name == "kite", name == "rook", name == "cairn"
    wheeled = scout or runner

    def local_size(v):
        return tuple(x / scale for x in v)

    def draw(emit):
        def plate(node, center, dimensions, skin=1, **shape):
            emit(node, local_size(center), local_size(dimensions), skin, **shape)

        def cylinder(node, center, diameter, span, skin, axis=None, sides=10, taper=1):
            plate(
                node,
                center,
                (diameter, span, diameter),
                skin,
                axis=axis,
                sides=sides,
                taper=taper,
            )

        # Sloped upper glacis and an inset machinery bay. The short chassis
        # has a low centre well to clear the interceptors at full depression.
        plate(
            "Base",
            (0, deck * 0.44, 0),
            (width * 0.77, deck * 0.57, length * 0.83),
            0,
            taper=0.91,
        )
        plate(
            "Base",
            (0, deck * 0.78, -length * 0.06),
            (width * 0.65, deck * 0.45, length * (0.55 if runner else 0.76)),
            1,
            taper=0.8,
        )
        plate(
            "Base",
            (0, deck * 0.805, length * 0.31),
            (width * 0.49, deck * 0.29, length * 0.21),
            3,
            axis=(0, 1, 0.34),
            taper=0.75,
        )
        for side in (-1, 1):
            axle = (side, 0, 0)
            x = width * 0.39 * side
            radius = deck * (0.52 if wheeled else 0.366)
            wheels = 2 if wheeled else 5
            if not wheeled:
                plate(
                    "Base",
                    (x, radius, 0),
                    (width * 0.215, radius * 2, length * 0.93),
                    5,
                )
            for j in range(wheels):
                z = length * (0.62 if wheeled else 0.72) * (j / (wheels - 1) - 0.5)
                cylinder("Base", (x, radius, z), radius * 2, width * 0.212, 5, axle, 12)
                cylinder(
                    "Base",
                    (x + side * width * 0.101, radius, z),
                    radius * 1.49,
                    width * 0.04,
                    0,
                    axle,
                    taper=0.77,
                )
                cylinder(
                    "Base",
                    (x + side * width * 0.122, radius, z),
                    radius * 0.73,
                    width * 0.018,
                    4 if wheeled else 1,
                    axle,
                    6,
                )
            # Armored fairings over each bogie, with a slit lamp in front.
            if not wheeled:
                plate(
                    "Base",
                    (x, deck * 0.75, 0),
                    (width * 0.232, deck * 0.33, length * 0.98),
                    0,
                )
            for sign in (-1, 1):
                z = sign * length * 0.273
                level = deck * (1.07 if wheeled else 0.89)
                plate(
                    "Base",
                    (x, level, z),
                    (width * 0.238, 0.054, length * 0.44),
                    3,
                    taper=0.89,
                )
                plate(
                    "Base",
                    (x, level + 0.027, z),
                    (width * 0.143, 0.017, length * 0.318),
                    1 if sign > 0 else 0,
                )
                plate(
                    "Base",
                    (x, level + 0.004, sign * length * 0.49),
                    (width * 0.127, 0.023, 0.019),
                    6 if sign > 0 else 4,
                )
                if not wheeled:
                    for i in range(3):
                        plate(
                            "Base",
                            (
                                x + side * width * 0.105,
                                deck * 0.637,
                                z + (i - 1) * length * 0.128,
                            ),
                            (width * 0.039, 0.074, length * 0.118),
                            1 if i == 1 else 0,
                            axis=(0, 1, 0.18),
                        )
            for i in range(3):
                plate(
                    "Base",
                    (side * width * 0.135, deck + 0.005, length * (-0.32 + 0.039 * i)),
                    (width * 0.177, 0.026, length * 0.028),
                    5,
                    axis=(0, 1, -0.4),
                )
        # A circular traverse ring carries the turret. The gun remains free
        # to elevate independently of the sloping cheeks on the cupola.
        diameter = width * (0.42 if runner else 0.53)
        cylinder("Base", (0, deck, ring), diameter, 0.05, 0, sides=16)
        cylinder(
            "Swivel",
            (0, (height + deck) * 0.5, ring),
            diameter * 0.88,
            height - deck + 0.022,
            5,
            sides=16,
        )
        cylinder("Swivel", (0, height - 0.018, ring), diameter, 0.025, 4, sides=16)
        if scout:
            plate("Swivel", (0, 0.254, ring), (0.188, 0.084, 0.173), 3, taper=0.74)
            plate("Swivel", (0, 0.299, ring - 0.04), (0.125, 0.039, 0.076), 0)
            plate("Swivel", (-0.047, 0.338, ring - 0.04), (0.013, 0.08, 0.014), 1)
            plate("Swivel", (-0.017, 0.379, ring - 0.04), (0.17, 0.045, 0.044), 0)
            plate("Swivel", (-0.017, 0.379, ring - 0.018), (0.128, 0.018, 0.01), 6)
        elif runner:
            plate("Swivel", (0, 0.344, -0.039), (0.193, 0.16, 0.247), 3, taper=0.74)
            plate("Swivel", (0, 0.424, -0.045), (0.139, 0.027, 0.166), 1)
            plate("Swivel", (0, 0.377, 0.075), (0.17, 0.057, 0.036), 0)
            plate("Swivel", (0, 0.378, 0.096), (0.108, 0.021, 0.012), 6)
            for s in (-1, 1):
                plate(
                    "Swivel",
                    (0.123 * s, 0.35, 0.013),
                    (0.081, 0.135, 0.107),
                    0,
                    axis=(s * -0.16, 1, 0.21),
                )
                plate("Swivel", (0.127 * s, 0.403, 0.023), (0.079, 0.036, 0.112), 1)
                cylinder(
                    "Swivel", (0.156 * s, 0.359, 0.027), 0.066, 0.028, 4, (s, 0, 0), 8
                )
                plate(
                    "Swivel",
                    (0.053 * s, 0.414, -0.151),
                    (0.019, 0.134, 0.017),
                    5,
                    axis=(s * 0.15, 1, -0.24),
                )
        elif mortar:
            for s in (-1, 1):
                plate(
                    "Swivel",
                    (0.124 * s, 0.258, 0),
                    (0.096, 0.141, 0.292),
                    3,
                    taper=0.83,
                )
                plate("Swivel", (0.122 * s, 0.336, -0.04), (0.074, 0.018, 0.138), 7)
                cylinder("Swivel", (0.163 * s, 0.298, 0.058), 0.09, 0.038, 0, (s, 0, 0))
                cylinder(
                    "Swivel", (0.182 * s, 0.298, 0.058), 0.052, 0.012, 4, (s, 0, 0), 6
                )
            plate("Breech", (0, 0.298, -0.036), (0.14, 0.142, 0.235), 5)
            plate("Breech", (0, 0.372, -0.05), (0.122, 0.021, 0.16), 1)
        else:
            plate(
                "Swivel", (0, 0.304, ring + 0.03), (0.48, 0.173, 0.417), 3, taper=0.76
            )
            plate(
                "Swivel", (0, 0.387, ring + 0.01), (0.326, 0.042, 0.321), 1, taper=0.93
            )
            cylinder("Swivel", (0.067, 0.417, ring - 0.055), 0.14, 0.029, 0, sides=12)
            cylinder("Swivel", (0.067, 0.434, ring - 0.055), 0.107, 0.012, 3, sides=12)
            plate("Swivel", (-0.102, 0.424, ring + 0.052), (0.091, 0.054, 0.105), 0)
            plate("Swivel", (-0.102, 0.425, ring + 0.104), (0.063, 0.02, 0.016), 6)
            for s in (-1, 1):
                plate(
                    "Swivel",
                    (0.158 * s, 0.292, ring + 0.174),
                    (0.176, 0.161, 0.245),
                    0,
                    axis=(s * 0.24, 1, 0.29),
                    taper=0.76,
                )
                plate(
                    "Swivel",
                    (0.172 * s, 0.371, ring + 0.19),
                    (0.117, 0.022, 0.185),
                    3,
                    axis=(s * 0.24, 1, 0.29),
                )
                for n in range(3):
                    cylinder(
                        "Swivel",
                        (0.198 * s, 0.367, ring - 0.066 + n * 0.046),
                        0.036,
                        0.088,
                        5,
                        (s * 0.77, 0.65, 0),
                        8,
                    )

        def gun(suffix):
            hinge = "Breech" + suffix
            start, end = pins[hinge], pins["Port" + suffix]
            aim = tuple(b - a for a, b in zip(start, end))
            length_gun = math.hypot(*aim)

            def tube(lo, hi, factor, skin, taper=1):
                center = tuple(a + (lo + hi) * 0.5 * v for a, v in zip(start, aim))
                cylinder(
                    hinge,
                    center,
                    bore * factor,
                    length_gun * (hi - lo),
                    skin,
                    aim,
                    12,
                    taper,
                )

            tube(-0.14, 0.28, 1.67, 0, 0.84)
            tube(0.25, 0.93, 1, 1)
            for i in range(3):
                tube(0.32 + i * 0.087, 0.368 + i * 0.087, 1.21, 4 if i == 0 else 0)
            tube(0.82, 0.997, 1.29, 7 if mortar else 5)
            tube(0.988, 1, 0.82, 0 if mortar else 6)

        gun("")
        if runner:
            gun("2")

    return model(joints, draw, parents)


def rally():
    """A split amber pennant and illuminated locator on a steel mast."""

    def draw(box):
        box("Mast", (0, 0.11, 0), (0.58, 0.2, 0.58), 0)
        box("Mast", (0, 1.28, 0), (0.105, 2.55, 0.105), 2)
        box("Mast", (0, 2.58, 0), (0.19, 0.21, 0.19), 6)
        for i in range(7):
            x = 0.10 + i * 0.125
            z = 0.07 * math.sin(i * 1.2)
            for side in (-1, 1):
                box(
                    "Mast",
                    (x, 2.09 + side * (0.137 + 0.014 * i), z),
                    (0.14, 0.28 - i * 0.022, 0.1),
                    2 if i == 1 else 4,
                )

    return model([("Mast", (0, 0, 0), IDENTITY)], draw)
