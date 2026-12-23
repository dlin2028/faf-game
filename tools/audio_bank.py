"""Synthesize cues and wrap mono PCM in the XACT bank formats RTS Core reads."""

from functools import lru_cache
from math import exp, sin, tau
from struct import pack, pack_into

RATE = 24000
CUES = ("Key", "Confirm", "Pulse", "Rupture", "Ready", "Victory", "Loss")


def sample(index, t, noise):
    def tone(freq, sweep=0):
        return sin(tau * t * (freq + t * sweep))

    if index == 0:
        return exp(-85 * t) * (tone(1480) + 0.25 * noise)
    if index == 1:
        return exp(-32 * t) * (tone(660) + 0.4 * tone(990))
    if index == 2:
        return exp(-23 * t) * (tone(245, -610) + 0.5 * noise + 0.6 * tone(94))
    if index == 3:
        return (noise + tone(78, -35) * 0.85) * exp(-5.8 * t) + noise * exp(-22 * t)
    chords = ((523, 784), (392, 494, 587, 784), (330, 311, 247, 196))
    return sum(
        sin(tau * (t - j * 0.14) * f) * exp(-4 * (t - j * 0.14))
        for j, f in enumerate(chords[index - 4])
        if t >= j * 0.14
    )


@lru_cache(maxsize=1)
def sounds():
    name = b"Kiln"
    n = len(CUES)
    global_data = bytearray(96)
    pack_into("<4sHH", global_data, 0, b"XGSF", 43, 42)
    pack_into("<H", global_data, 19, 3)
    pack_into("<I", global_data, 33, 96)
    pack_into("<I", global_data, 45, 126)
    labels = bytearray()
    for i in range(3):
        global_data += pack("<BHHBHBB", 255, 0, 0, 0, 65535 if i == 0 else 0, 180, 1)
    for label in (b"Global", b"Interface", b"World"):
        global_data += pack("<IH", 144 + len(labels), 65535)
        labels += label + b"\0"
    global_data += labels

    bank = bytearray(208)
    data = bytearray()
    entries = bytearray()
    fmt = 4 | (RATE << 5) | (2 << 23) | (1 << 31)
    pack_into("<4sII", bank, 0, b"WBND", 43, 42)
    pack_into("<4I", bank, 12, 64, 96, 160, n * 24)
    pack_into("<II64sIIII", bank, 64, 0, n, name, 24, 0, 4, fmt)
    audio_offset = 160 + n * 24
    bank = bank[:160]
    state = 34598
    cue = bytearray(208)
    pack_into("<4sHH", cue, 0, b"SDBK", 43, 42)
    pack_into("<H", cue, 19, n)
    pack_into("<H", cue, 25, n)
    pack_into("<BH", cue, 27, 1, n)
    pack_into("<I", cue, 34, 208)
    pack_into("<I", cue, 58, 144)
    pack_into("<II", cue, 66, 208 + n * 5, 208 + n * 11)
    pack_into("<64s", cue, 74, name)
    pack_into("<64s", cue, 144, name)
    indices = bytearray()
    effects = bytearray()
    titles = bytearray()
    for i, title in enumerate(CUES):
        frames = int(RATE * (0.07, 0.12, 0.31, 1, 0.9, 1.8, 1.8)[i]) & ~1
        entries += pack("<6I", frames << 4, fmt, len(data), frames * 2, 0, 0)
        for k in range(frames):
            state = (1664525 * state + 1013904223) & 0xFFFFFFFF
            wave = sample(i, k / RATE, state / 2147483648 - 1)
            env = min(1, k / 26, (frames - k) / 160)
            data += pack("<h", int(9000 * wave * env))
        cue += pack("<BI", 0, 208 + n * 11 + i * 12)
        indices += pack("<IH", 208 + n * 23 + len(titles), 65535)
        titles += title.encode() + b"\0"
        effects += pack("<BHBhBHHB", 0, 2 if i in (2, 3) else 1, 160, 0, 64, 12, i, 0)
    pack_into("<2I", bank, 44, audio_offset, len(data))
    return {
        "sounds/supcom.xgs": bytes(global_data),
        "sounds/kiln.xwb": bytes(bank + entries + data),
        "sounds/kiln.xsb": bytes(cue + indices + effects + titles),
    }
