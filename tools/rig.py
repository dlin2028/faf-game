"""Generate the headless SCM joints for construction and repair."""
from pathlib import Path
from struct import pack


def skeleton():
    # Origin, rotating upper chassis, shoulder and emitter. No render triangles.
    joints = [
        ('base', -1, (0, 0, 0)),
        ('pivot', 0, (0, 1.2, 0)),
        ('tool', 1, (-.55, .2, 0)),
        ('probe', 2, (0, 0, 1.1)),
    ]
    return encode(joints)


def encode(joints, rotations=None):
    names = bytearray()
    records = bytearray()
    positions = []
    rotations = rotations or {}
    for name, parent, local in joints:
        name_index = 64 + len(names)
        names.extend(name.encode('ascii')+b'\0')
        origin = positions[parent] if parent >= 0 else (0, 0, 0)
        xyz = tuple(a+b for a, b in zip(local, origin))
        positions.append(xyz)
        records.extend(pack('<23fIiII', 1,0,0,0, 0,1,0,0, 0,0,1,0,
                            *(-v for v in xyz),1, *local, *rotations.get(name, (1,0,0,0)), name_index, parent, 0,0))
    names.extend(bytes(-len(names) % 16))
    table = 64 + len(names)
    end = table + len(records)
    header = pack('<4s11I', b'MODL', 5, table, 1, end, 0, 0, end, 0, end, 0, len(joints))
    return header+bytes(16)+names+records


def pump():
    """An intake, piston and outlet provide three repair targets."""
    return encode([
        ('Foot', -1, (0, 0, 0)),
        ('Intake', 0, (-.25, .7, .14)),
        ('Piston', 0, (0, .9, -.28)),
        ('Outlet', 0, (.25, .7, .14)),
    ])


def yard(faction):
    """The scout rail holds the smaller chassis 0.2 units lower.

    Headless normalizes these single-precision rotations on attachment.
    Keep the small tilt so the build platform faces exactly the same way.
    """
    center, tilt = {
        1: ((0, .89074173, .3347001), 1.7457797e-8),
        2: ((.00756264, .49511108, .3543445), 5.9604638e-8),
    }[faction]
    joints = [('Mill', -1, (0, 0, 0)), ('Rail', 0, center)]
    x, y, z = center
    joints.append(('Scout', 0, (x, y-.2, z)))
    orientation = (.7071067, tilt, .7071067, tilt)
    return encode(joints, {'Rail': orientation, 'Scout': orientation})


if __name__ == '__main__':
    destination = Path(__file__).resolve().parents[1] / 'lua'
    (destination / 'pump.scm').write_bytes(pump())
    (destination / 'marshal.scm').write_bytes(skeleton())
    for faction in (1, 2):
        (destination / f'yard{faction}.scm').write_bytes(yard(faction))
