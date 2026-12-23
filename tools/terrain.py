"""Build the Switchyard headless map. Use --check to read it without writing."""

from argparse import ArgumentParser
from io import BytesIO
from pathlib import Path
from struct import calcsize, pack, unpack


MAP = Path(__file__).resolve().parents[1] / "maps/switchyard/switchyard.scmap"
SIZE = 128


def terrain() -> bytes:
    data = bytearray(b"Map\x1a" + pack("<I", 2))
    data += pack("<IIff", 0xBEEFFEED, 2, SIZE, SIZE)
    data += "Switchyard\0".encode("utf-16le")
    data += pack("<II", 0, 0)  # No preview metadata or image.

    data += pack("<IIIf", 55, SIZE, SIZE, 1 / 128)
    data += pack("<H", 2 * 128) * (SIZE + 1) ** 2
    data += bytes(4)  # Shader flag and three empty strings.
    data += pack("<I", 0) + bytes(23 * 4)  # Environment count and lighting.
    data += pack("<Bfff", 0, 0, 0, 0)
    data += bytes(20 * 4 + 2 + 4 * 4)  # Water shader values and two empty paths.
    data += pack("<ffB", 0, 0, 0) * 4  # Wave scales and empty paths.
    data += pack("<I", 0)  # Wave generators.
    data += pack("<Bf", 0, 1) * 19  # Empty texture paths with unit scale.
    data += pack("<4I", 0, 0, 0, 0)  # Decal counters, entries and groups.
    data += pack("<3I", SIZE, SIZE, 0)  # No legacy records.
    data += pack("<3I", 0, 0, 0)  # Two empty stratum masks and no water maps.
    data += bytes(3 * (SIZE // 2) ** 2)
    data += b"\x01" * SIZE ** 2  # Passable terrain.
    data += pack("<I", 0)  # Props.
    return bytes(data)


def check(data: bytes) -> None:
    stream = BytesIO(data)

    def expect(fmt, *expected):
        offset = stream.tell()
        actual = unpack("<" + fmt, stream.read(calcsize("<" + fmt)))
        if actual != expected:
            raise ValueError(f"Unexpected {fmt} field at byte {offset}")

    expect("4sIIIff", b"Map\x1a", 2, 0xBEEFFEED, 2, 128, 128)
    expect("22sII", "Switchyard\0".encode("utf-16le"), 0, 0)
    expect("IIIf", 55, 128, 128, 1 / 128)
    expect("33282s", b"\0\x01" * (129 * 129))
    expect("4sI92s", bytes(4), 0, bytes(92))
    expect("Bfff", 0, 0, 0, 0)
    expect("98s", bytes(98))
    for _ in range(4):
        expect("ffB", 0, 0, 0)
    expect("I", 0)
    for _ in range(19):
        expect("Bf", 0, 1)
    expect("10I", 0, 0, 0, 0, 128, 128, 0, 0, 0, 0)
    expect("12288s", bytes(3 * 64 * 64))
    expect("16384s", b"\x01" * (128 * 128))
    expect("I", 0)
    if stream.read(1):
        raise ValueError("Trailing bytes after props")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    if not parser.parse_args().check:
        MAP.parent.mkdir(parents=True, exist_ok=True)
        MAP.write_bytes(terrain())
    check(MAP.read_bytes())
    print(f"Verified {MAP}")
