"""Check completed rr matches against the current independent catalog offline."""
import argparse
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

if __package__:
    from . import lockstep as net
else:
    import lockstep as net


def compare_trace(expected, actual, reference_rules, independent_rules):
    # These runs use the stock engine, without a negotiated opening.
    net.require(expected and expected[0] == reference_rules, "unexpected recorded reference catalog")
    net.require(actual and actual[0] == independent_rules, "unexpected independent catalog")
    for tick, (recorded, played) in enumerate(zip(expected, actual)):
        if tick and recorded != played:
            raise ValueError(f"tick {tick}: recorded {recorded}, independent {played}")
    net.require(len(actual) == len(expected),
                f"expected {len(expected)} ticks, replay produced {len(actual)}")


def check(run, engine, reference_rules, independent_rules):
    report = json.loads((run / 'report.json').read_bytes())
    net.require(report['pair'] == 'rr' and not report['negotiated'] and report['ended'],
                "expected a completed rr match")
    bots = report.get('bots', 0)
    net.require(bots in net.LAYOUTS.get(report['map'], ()), "unsupported map or army count")
    last = report['ticks'] - 1
    # A spectator match has two checksum sources and no scripted inputs.
    watch = bool(report.get('watch'))
    audit = net.audit(run, last, report['seeds'], 2 + bots, report['interactive'] or watch)
    if watch:
        net.require(audit['commands'] == 0, "external orders in spectator match")
    if report.get('opponent'):
        net.require(not net.table(run / 'answer' / 'orders'), "external orders on native opponent")
    net.check_verdict(audit, False)
    for key, value in audit.items():
        net.require(report[key] == value, f"recorded {key} disagrees with network audit")

    env = {key: value for key, value in os.environ.items() if not key.startswith('BASIN_')}
    for seat in ('offer', 'answer'):
        peer = run / seat
        expected = net.digests(peer / 'digests', last)
        with TemporaryDirectory() as tmp:
            out = Path(tmp)
            command = [engine, '--replay', peer / 'match.scfareplay',
                       '/init', net.ROOT / 'bin/SupComDataPath.lua',
                       '--checksum-period', '1', '--digests', 'digests',
                       '/log', out / 'sim.log', '/prefs', out / 'prefs', '/notelemetry']
            with (out / 'stdout').open('wb') as stream:
                subprocess.run(command, cwd=out, env=env, stdout=stream, stderr=subprocess.STDOUT,
                               timeout=90, check=True)
            net.check_sim(out / 'sim.log')
            path = out / 'digests'
            actual = net.digests(path, len(path.read_text().splitlines()) - 1)
            compare_trace(expected, actual, reference_rules, independent_rules)
            net.require(net.finish(out, last) == net.finish(peer, last), "replay outcome differs")
    outcome = f"team {report['winner']} won" if report['winner'] else "draw"
    return f"{report['map']}, {report['ticks']} ticks, {outcome} at tick {report['decided']}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('matches', type=Path, nargs='+')
    parser.add_argument('--engine', type=Path, default=net.ENGINE)
    args = parser.parse_args()
    reference_rules = json.loads(net.catalog.PROFILE.read_bytes())['r']['rules']
    independent_rules = net.catalog.verify('i', net.ROOT)
    failed = False
    for match in args.matches:
        try:
            summary = check(match.resolve(), args.engine.resolve(), reference_rules, independent_rules)
        except (KeyError, OSError, ValueError, subprocess.SubprocessError) as error:
            print(f"FAIL {match}: {error}", flush=True)
            failed = True
        else:
            print(f"PASS {match}: {summary}", flush=True)
    return int(failed)


if __name__ == '__main__':
    raise SystemExit(main())
