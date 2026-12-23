"""Build a private interoperability test executable from an existing Ninja build.

Uses the local build's own compile and link arguments. Does not change the
engine checkout, build objects or executable. Never ship the resulting build.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import shlex
import subprocess
import tempfile

from catalog import ROOT, PROFILE


def build_peer(build):
    cache = (build / 'CMakeCache.txt').read_text()

    def setting(key):
        return re.search(rf'^{key}:[^=]+=(.*)$', cache, re.M)[1]

    source = Path(setting('CMAKE_HOME_DIRECTORY')) / 'src/moho/sim'
    ninja = setting('CMAKE_MAKE_PROGRAM')
    if not (build / 'headless').is_file() or setting('SCFA_HEADLESS_LIVE') != 'ON':
        raise RuntimeError('Build the unmodified headless target with live networking first')
    commands = subprocess.check_output([ninja, '-t', 'commands', 'headless'], cwd=build, text=True)
    compiler, = [shlex.split(line) for line in commands.splitlines() if line.endswith('/sim/Sim.cpp')]
    link = shlex.split(commands.splitlines()[-1])
    if link[:2] != [':', '&&'] or link[-2:] != ['&&', ':']:
        raise RuntimeError('Unexpected Ninja linker command')
    link = link[2:-2]
    runs = ROOT / '.runs'
    runs.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=runs) as tmp:
        temp = Path(tmp)
        # The only local source insertion is at the end of the sim constructor.
        unit = (source / 'Sim.cpp').read_text()
        body = (source / 'SimSyncData.inl').read_text()
        marker = body.index('\n}', body.index('\nSim::Sim('))
        if body[marker:].strip() != '}' or 'SimChecksum after rules' not in body[:marker][-250:]:
            raise RuntimeError('Unsupported engine revision')
        modified = body[:marker] + '\n  faf_game::negotiate(mContext);' + body[marker:]
        (temp / 'SimSyncData.inl').write_text(modified)
        (temp / 'Sim.cpp').write_text('#include "exchange.hpp"\n' + unit)
        pins = json.loads(PROFILE.read_text())
        if not all(re.fullmatch('[0-9a-f]{32}', pins[r]['rules']) for r in 'ri'):
            raise ValueError('Invalid profile')
        (temp / 'catalog_pins.hpp').write_text(f"""namespace faf_game {{
constexpr auto profile_id = "{sha256(PROFILE.read_bytes()).hexdigest()}";
constexpr auto reference = "{pins['r']['rules']}";
constexpr auto independent = "{pins['i']['rules']}";
}}
""")
        original = compiler[compiler.index('-o')+1]
        obj = str(temp / 'negotiated.o')
        for flag, value in [('-MT', obj), ('-MF', obj+'.d'), ('-o', obj), ('-c', str(temp / 'Sim.cpp'))]:
            compiler[compiler.index(flag)+1] = value
        compiler += ['-I', str(temp), '-I', str(ROOT/'interop'), '-I', str(source)]
        subprocess.run(compiler, cwd=build, check=True)
        link[link.index(original)] = obj
        output = temp / 'basin-peer'
        link[link.index('-o')+1] = str(output)
        subprocess.run(link, cwd=build, check=True)
        print(output.replace(runs / 'basin-peer'))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--build', type=Path, default=ROOT.parent / 'scfa-re/build/macos-clang-arm64-release')
    build_peer(parser.parse_args().build.resolve())
