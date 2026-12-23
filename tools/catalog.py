"""Fingerprint game data for the opt-in Basin interoperability experiment."""
from hashlib import sha256
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]
PROFILE = ROOT / 'interop/basin.json'


def fingerprint(root, directories):
    h = sha256()
    for directory in sorted(directories):
        base = root / directory
        if not base.is_dir() or base.is_symlink():
            raise ValueError(f'Invalid content directory: {base}')
        for path in sorted(base.rglob('*')):
            if path.is_symlink():
                raise ValueError(f'Unexpected symlink: {path}')
            if path.is_file() and path.name != '.DS_Store':
                item = sha256()
                with path.open('rb') as source:
                    for block in iter(lambda: source.read(1024 * 1024), b''):
                        item.update(block)
                h.update(path.relative_to(root).as_posix().encode() + b'\0' + item.digest())
    return h.hexdigest()


def verify(role, root):
    manifest = json.loads(PROFILE.read_text())
    if fingerprint(ROOT, ['maps']) != manifest['maps']:
        raise ValueError('Unapproved map content')
    if role in ('r', 'd') and fingerprint(ROOT, ['interop/headless']) != manifest['headless']:
        raise ValueError('Unapproved headless hook')
    if role in ('i', 'd') and fingerprint(root if role == 'i' else ROOT, ['rigs']) != manifest['rigs']:
        raise ValueError('Unapproved duel geometry')
    if role == 'd':
        role = 'r'
    dirs = ['gamedata'] if role == 'r' else ['lua', 'bin']
    if fingerprint(root, dirs) != manifest[role]['files']:
        raise ValueError(f'Unapproved {role} data files')
    return manifest[role]['rules']


if __name__ == '__main__':
    import sys
    print(fingerprint(Path(sys.argv[1]), sys.argv[2:]))
