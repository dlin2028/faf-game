"""Generate a headless SCM joint hierarchy for the Marshal construction arm."""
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


def encode(joints):
    names = bytearray()
    records = bytearray()
    positions = []
    for name, parent, local in joints:
        name_index = 64 + len(names)
        names.extend(name.encode('ascii')+b'\0')
        origin = positions[parent] if parent >= 0 else (0, 0, 0)
        xyz = tuple(a+b for a, b in zip(local, origin))
        positions.append(xyz)
        records.extend(pack('<23fIiII', 1,0,0,0, 0,1,0,0, 0,0,1,0,
                            *(-v for v in xyz),1, *local, 1,0,0,0, name_index, parent, 0,0))
    names.extend(bytes(-len(names) % 16))
    table = 64 + len(names)
    end = table + len(records)
    header = pack('<4s11I', b'MODL', 5, table, 1, end, 0, 0, end, 0, end, 0, len(joints))
    return header+bytes(16)+names+records


if __name__ == '__main__':
    (Path(__file__).resolve().parents[1]/'lua/marshal.scm').write_bytes(skeleton())
