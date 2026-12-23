"""Local 3D player windows for a pair of live scfa-re processes."""
import argparse
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import secrets
import socket
import struct
import threading
import time
import webbrowser

if __package__:
    from .lockstep import PAIRS, ROOT, play
else:
    from lockstep import PAIRS, ROOT, play


class Seat:
    def __init__(self, folder, channel, index):
        self.folder = folder
        self.channel = channel
        self.index = index
        self.route = '/' + secrets.token_urlsafe(18) + '/'
        self.view = None
        self.offset = 0
        self.log_offset = 0
        self.desync = None
        self.outcome = None
        self.confirmed = None
        self.lock = threading.Lock()

    def read(self):
        with self.lock:
            log = self.folder / 'sim.log'
            if self.desync is None and log.exists():
                with log.open('rb') as stream:
                    stream.seek(self.log_offset)
                    for line in stream:
                        if not line.endswith(b'\n'):
                            break
                        self.log_offset += len(line)
                        victory = re.search(rb'BASIN victory ([012]) at (\d+)', line)
                        if victory:
                            self.outcome = dict(winner=int(victory[1]), tick=int(victory[2]))
                        found = re.search(rb'Beat (\d+) checksum does not match', line)
                        if found:
                            self.desync = int(found[1])
                            break
            path = self.folder / 'view.jsonl'
            if path.exists():
                with path.open('rb') as stream:
                    stream.seek(self.offset)
                    for line in stream:
                        if not line.endswith(b'\n'):
                            break
                        self.offset += len(line)
                        sample = json.loads(line)
                        if 'beat' in sample:
                            self.view = sample
            return self.view

    def order(self, data, action="move"):
        unit, x, z = data['unit'], float(data['x']), float(data['z'])
        sample = self.read()
        if not (self.desync is None and self.outcome is None and sample and type(unit) is int and any(u[0] == unit for u in sample['own'])
                and 1 <= x <= 127 and 1 <= z <= 127):
            raise ValueError('invalid order')
        message = struct.pack('=Iff', unit, x, z)
        if action == 'build':
            builder = next(u for u in sample['own'] if u[0] == unit)
            generators = {'uel0001': 1, 'ual0001': 2}
            if builder[1] not in generators or not x.is_integer() or not z.is_integer():
                raise ValueError('expected a supported engineer and grid coordinate')
            message += struct.pack('=I', generators[builder[1]])
        elif action != 'move':
            raise ValueError('unknown action')
        self.channel.send(message)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, data, mime='application/json'):
        self.send_response(200)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('X-Frame-Options', 'DENY')
        self.end_headers()
        try:
            self.wfile.write(data)
        except BrokenPipeError:
            pass

    def route(self):
        if self.headers.get('Host') == self.server.address:
            for seat in self.server.seats:
                if self.path.startswith(seat.route):
                    return seat, self.path[len(seat.route):]
        return None, None

    def do_GET(self):
        seat, path = self.route()
        if path == 'state':
            self.reply(json.dumps(dict(seat=seat.index, view=seat.read(), desync=seat.desync, outcome=seat.confirmed)).encode())
        elif path in self.server.assets:
            self.reply(*self.server.assets[path])
        else:
            self.send_error(404)

    def do_POST(self):
        seat, path = self.route()
        if (path not in ('move', 'build') or self.headers.get('Origin') != 'http://' + self.server.address
                or self.headers.get('Content-Type') != 'application/json'):
            return self.send_error(403)
        try:
            length = int(self.headers.get('Content-Length', 0))
            if not 0 < length <= 256:
                raise ValueError()
            seat.order(json.loads(self.rfile.read(length)), path)
        except (TypeError, KeyError, ValueError, OSError, OverflowError):
            return self.send_error(400)
        self.reply(b'{}')


class PlayerWindows:
    def __init__(self, auto_open, port):
        self.auto_open = auto_open
        self.writers, self.inputs = zip(*(socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)
                                          for _ in range(2)))
        self.http = ThreadingHTTPServer(('127.0.0.1', port), Handler)
        self.http.address = '127.0.0.1:' + str(self.http.server_port)
        self.http.assets = {}
        for name in ['index.html', 'hud.css', 'game.js', 'world.js', 'combat.js', 'three.module.js', 'three.core.js']:
            directory = ROOT / ('node_modules/three/build' if name.startswith('three.') else 'web')
            kind = {'js': 'text/javascript', 'css': 'text/css', 'html': 'text/html'}[name.split('.')[-1]]
            self.http.assets['' if name == 'index.html' else name] = ((directory / name).read_bytes(), kind)
        self.thread = threading.Thread(target=self.http.serve_forever, daemon=True)

    def start(self, run, seats=(0, 1)):
        self.http.seats = [Seat(run / ('offer', 'answer')[i], self.writers[i], i) for i in seats]
        self.thread.start()
        for seat in self.http.seats:
            address = 'http://' + self.http.address + seat.route
            print(f'Player {seat.index+1}  {address}', flush=True)
            if self.auto_open:
                webbrowser.open_new_tab(address)

    def finish(self, report):
        if not report:
            return
        for seat in self.http.seats:
            seat.read()
            expected = dict(winner=report['winner'], tick=report['decided'])
            if seat.outcome != expected:
                raise ValueError('observed result differs from match verdict')
            seat.confirmed = expected
        # Leave time for each tab to fetch the verified result before shutdown.
        time.sleep(2)

    def close(self):
        if self.thread.is_alive():
            self.http.shutdown()
        self.http.server_close()
        for sock in self.inputs + self.writers:
            sock.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pair', choices=PAIRS, default='ii')
    parser.add_argument('--reference', type=Path, default=ROOT.parent/'game')
    parser.add_argument('--no-open', action='store_true')
    parser.add_argument('--port', type=int, default=0)
    parser.add_argument('--last', type=int, default=6000)
    parser.add_argument('--pace', type=int, default=100)
    args = parser.parse_args()
    if not (ROOT/'node_modules/three/build/three.module.js').is_file():
        parser.error('Install Three.js with npm ci first')
    if args.pace < 1 or args.last < 1:
        parser.error('Use a positive tick limit and pace')
    windows = PlayerWindows(not args.no_open, args.port)
    try:
        inits = [(ROOT if role == 'i' else args.reference) / 'bin/SupComDataPath.lua' for role in args.pair]
        run = play(ROOT/'.runs/basin-peer', inits, 'basin', last=args.last, pace=args.pace,
             timeout=60 + args.last*args.pace/500, negotiate=args.pair[0] != args.pair[1], controls=windows,
             duel='d' in args.pair)
        report = json.loads((run/'report.json').read_bytes())
        if report['ended']:
            windows.finish(report)
    except KeyboardInterrupt:
        print('Stopped the local session.')
    finally:
        windows.close()
