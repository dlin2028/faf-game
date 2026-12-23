from math import hypot
from pathlib import Path
from struct import Struct, pack


def prism(x0, x1, profile):
    """Extrude a convex (height, depth) outline, wound toward positive X."""
    left = [(x0, y, z) for y, z in profile]
    right = [(x1, y, z) for y, z in profile]
    yield left[::-1], (-1, 0, 0), (0, -1, 0), (0, 0, 1)
    yield right, (1, 0, 0), (0, 1, 0), (0, 0, 1)
    for i, (y, z) in enumerate(profile):
        dy, dz = y - profile[i - 1][0], z - profile[i - 1][1]
        length = hypot(dy, dz)
        a, b = dy / length, dz / length
        rim = [left[i - 1], left[i], right[i], right[i - 1]]
        yield rim, (0, b, -a), (0, a, b), (1, 0, 0)


def runner():
    yield from prism(-.35, .35, [
        (.14, -.61), (.28, -.70), (.41, -.56),
        (.41, .31), (.30, .70), (.14, .58),
    ])
    yield from prism(-.24, .24, [
        (.41, -.44), (.60, -.31), (.60, .02), (.41, .27),
    ])
    tire = [(.00, -.08), (.11, -.19), (.27, -.19), (.38, -.08),
            (.38, .08), (.27, .19), (.11, .19), (.00, .08)]
    for axle in (-.42, .42):
        profile = [(y, axle + z) for y, z in tire]
        yield from prism(-.50, -.34, profile)
        yield from prism(.34, .50, profile)


def build():
    vertex = Struct("<16f4B")
    vertices = bytearray()
    indices = []
    for points, normal, tangent, binormal in runner():
        first = len(vertices) // vertex.size
        for point in points:
            uv = tuple(.5 + .5 * sum(p * d for p, d in zip(point, axis))
                       for axis in (tangent, binormal))
            vertices.extend(vertex.pack(*point, *normal, *tangent, *binormal,
                                        *uv, *uv, 0, 0, 0, 0))
        for i in range(2, len(points)):
            indices.extend((first, first + i - 1, first + i))

    header = Struct("<4s11I")
    data = bytearray(header.size)

    def section(tag, payload):
        data.extend(b"X" * (-(len(data) + 4) % 32))
        data.extend(tag)
        offset = len(data)
        data.extend(payload)
        return offset

    section(b"NAME", b"Root\0")
    identity = [int(i % 5 == 0) for i in range(16)]
    root = pack("<16f3f4fIiII", *identity, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0)
    bone = section(b"SKEL", root)
    positions = section(b"VTXL", vertices)
    triangles = section(b"TRIS", pack(f"<{len(indices)}H", *indices))
    info = b"Switchyard runner\0"
    metadata = section(b"INFO", info)
    header.pack_into(data, 0, b"MODL", 5, bone, 1, positions, 0,
                     len(vertices) // vertex.size, triangles, len(indices),
                     metadata, len(info), 1)
    return data


if __name__ == "__main__":
    path = Path(__file__).resolve().parents[1] / "lua" / "runner.scm"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(build())
