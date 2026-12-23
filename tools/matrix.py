"""Local two-player regression suite. A timed opening is not a victory."""
import argparse
from pathlib import Path

from lockstep import ROOT, play
from review import review


def matrix(reference, last):
    for roles, seed, factions, negative in (
        ('rr', 127, (1, 2), False),
        ('ii', 127, (1, 2), False),
        ('ri', 127, (1, 2), False),
        ('ir', 3232, (1, 2), False),
        ('ir', 991, (4, 1), False),
        ('ri', 127, (1, 2), True),
        ('ir', 127, (1, 2), True),
    ):
        files = [(reference if role == 'r' else ROOT) / 'bin/SupComDataPath.lua' for role in roles]
        run = play(ROOT/'.runs/basin-peer', files, 'basin', seed=seed, last=last, pace=15,
                   factions=factions, negative=negative, negotiate=True)
        if not negative:
            review(run, reference)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--reference', type=Path, default=ROOT.parent/'game')
    parser.add_argument('--last', type=int, default=500)
    args = parser.parse_args()
    matrix(args.reference, args.last)
