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
    from . import pilot
    from .lockstep import PAIRS, ROOT, battlefield, play
else:
    import pilot
    from lockstep import PAIRS, ROOT, battlefield, play


# Public Delta markers from the map definition. Commands must hit the
# center of a resource cell, including its half-unit offset.
DEPOSITS = [(base + dx, 23.5 + 30 * row + dz)
            for row in range(8) for base in (76.5, 180.5)
            for dx in (-8, 8) for dz in (-7, 7)]


# The optional fourth datagram word encodes queue replacement in the high bit.
REPLACE_QUEUE = 1 << 31
TACTICS = {'stop': 0x100, 'engage': 0x101, 'patrol': 0x102}
ACTIONS = ('move', 'build', 'foundry', 'fitter', 'kite', 'lance', 'pump', *TACTICS)


class Seat:
    def __init__(self, folder, channel, index, quarry=False, *, delta=False):
        self.delta = delta
        self.quarry = quarry
        self.score = [0, 0]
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

    def frames(self):
        frames = []
        self.read(frames)
        return frames

    def read(self, frames=None):
        with self.lock:
            log = self.folder / 'sim.log'
            if self.desync is None and log.exists():
                with log.open('rb') as stream:
                    stream.seek(self.log_offset)
                    for line in stream:
                        if not line.endswith(b'\n'):
                            break
                        self.log_offset += len(line)
                        if self.quarry:
                            score = re.search(rb'QUARRY score (\d+) (\d+) at ', line)
                            if score:
                                self.score = [int(score[1]), int(score[2])]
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
                            if frames is not None:
                                frames.append(sample)
            return self.view

    def order(self, data, action="move", sample=None):
        unit, x, z = data['unit'], float(data['x']), float(data['z'])
        if sample is None:
            sample = self.read()
        edge = 255 if self.quarry or self.delta else 127
        if not (self.desync is None and self.outcome is None and sample and type(unit) is int and any(u[0] == unit for u in sample['own'])
                and 1 <= x <= edge and 1 <= z <= edge):
            raise ValueError('invalid order')
        message = struct.pack('=Iff', unit, x, z)
        replace = data.get('replace', False)
        if type(replace) is not bool:
            raise ValueError('invalid queue mode')
        builder = next(u for u in sample['own'] if u[0] == unit)
        if len(builder) > 7 and builder[7] < 1:
            raise ValueError('unfinished unit')
        product = 0
        if action in TACTICS:
            if builder[1] not in ('uel0001', 'ual0001', 'uel0105', 'ual0105', 'uel0101', 'ual0101', 'uel0201', 'ual0201'):
                raise ValueError('expected a mobile unit')
            if action == 'engage' and not builder[1].endswith(('0001', '0201')):
                raise ValueError('expected a combat unit')
            product = TACTICS[action]
            replace = replace or action == 'stop'
        elif action in ('build', 'foundry', 'fitter', 'kite', 'lance', 'pump'):
            builders = {'uel0001': 1, 'ual0001': 2, 'uel0105': 1, 'ual0105': 2}
            if action == 'lance':
                product = {'ueb0101': 13, 'uab0101': 14}.get(builder[1])
            elif action == 'kite':
                product = {'ueb0101': 11, 'uab0101': 12}.get(builder[1])
            elif action == 'fitter':
                product = {'ueb0101': 7, 'uab0101': 8}.get(builder[1])
            else:
                product = builders.get(builder[1])
                if action == 'pump':
                    if not (self.quarry or self.delta) or (x, z) not in DEPOSITS or not product:
                        raise ValueError('expected a mass deposit')
                    product += 8
                elif not x.is_integer() or not z.is_integer():
                    raise ValueError('expected a grid coordinate')
                if action == 'foundry' and product:
                    product += 4
            if not product:
                raise ValueError('unsupported production order')
        elif action != 'move':
            raise ValueError('unknown action')
        if product or replace:
            message += struct.pack('=I', product | (REPLACE_QUEUE if replace else 0))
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
            state = dict(seat=seat.index, allies=self.server.allies, front=self.server.front, rally=self.server.rally, march=self.server.march,
                         automated=seat.index in self.server.bots, rival=self.server.bots.get(1-seat.index),
                         view=seat.read(), desync=seat.desync, outcome=seat.confirmed)
            if self.server.watch:
                state.update(automated=True, exhibition=self.server.watch, profile=self.server.lead if seat.index == 0 else self.server.allies,
                             other=self.server.seats[1-seat.index].route)
            if self.server.opponent:
                state.update(opponent=self.server.opponent)
            if seat.quarry:
                state.update(score=seat.score, deposits=DEPOSITS)
            elif seat.delta:
                state.update(delta=True, deposits=DEPOSITS)
            self.reply(json.dumps(state).encode())
        elif path in self.server.assets:
            self.reply(*self.server.assets[path])
        else:
            self.send_error(404)

    def do_POST(self):
        seat, path = self.route()
        if (not seat or self.server.watch or seat.index in self.server.bots or path not in ACTIONS or self.headers.get('Origin') != 'http://' + self.server.address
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
    def __init__(self, auto_open, port, bots=None, allies=None, front=False, quarry=False, rally=False,
                 march=False, *, delta=False, watch=None, lead=None, opponent=None):
        self.auto_open = auto_open
        self.writers, self.inputs = zip(*(socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)
                                          for _ in range(2)))
        self.http = ThreadingHTTPServer(('127.0.0.1', port), Handler)
        self.http.address = '127.0.0.1:' + str(self.http.server_port)
        self.http.watch = watch
        self.http.lead = lead
        self.http.opponent = opponent
        self.http.bots = bots or {}
        self.http.allies = allies
        self.http.front = front
        self.http.rally = rally
        self.http.march = march
        self.delta = delta
        self.quarry = quarry
        self.controllers = []
        self.http.assets = {}
        for name in ['index.html', 'hud.css', 'game.js', 'world.js', 'combat.js', 'squad.js', 'three.module.js', 'three.core.js']:
            directory = ROOT / ('node_modules/three/build' if name.startswith('three.') else 'web')
            kind = {'js': 'text/javascript', 'css': 'text/css', 'html': 'text/html'}[name.split('.')[-1]]
            self.http.assets['' if name == 'index.html' else name] = ((directory / name).read_bytes(), kind)
        self.thread = threading.Thread(target=self.http.serve_forever, daemon=True)

    def start(self, run, seats=(0, 1)):
        for i, style in self.http.bots.items():
            cpu = Seat(run / ('offer', 'answer')[i], self.writers[i], i, self.quarry, delta=self.delta)
            controller = pilot.Controller(cpu, style, self.http.front)
            self.controllers.append(controller)
            controller.thread.start()
        humans = [i for i in seats if i not in self.http.bots and not (i == 1 and self.http.opponent)]
        seats = humans or [seats[0]]
        self.http.seats = [Seat(run / ('offer', 'answer')[i], self.writers[i], i, self.quarry, delta=self.delta) for i in seats]
        self.thread.start()
        for seat in self.http.seats:
            address = 'http://' + self.http.address + seat.route
            print(f'Player {seat.index+1}  {address}', flush=True)
            if self.auto_open and (not self.http.watch or seat.index == 0):
                webbrowser.open_new_tab(address)

    def verify_bots(self, run, report):
        if not self.controllers:
            return
        checks = {}
        for controller in self.controllers:
            controller.close()
            seat = controller.seat
            decisions = pilot.verify(seat.folder, seat.index, controller.style, report['ticks'], front=self.http.front)
            checks[seat.index+1] = dict(style=controller.style, decisions=decisions)
        report['pilots'] = checks
        (run/'report.json').write_text(json.dumps(report, indent=2)+'\n')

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
        for bot in self.controllers:
            if bot.thread.is_alive():
                bot.close()
        if self.thread.is_alive():
            self.http.shutdown()
        self.http.server_close()
        for sock in self.inputs + self.writers:
            sock.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pair', choices=PAIRS, default='ii')
    players = parser.add_mutually_exclusive_group()
    players.add_argument('--bot', choices=['1','2','both'], help='automate a Duel seat or watch two pilots')
    players.add_argument('--opponent', choices=['rush','adaptive','easy'], help='give army two to the in-engine AI')
    maps = parser.add_mutually_exclusive_group()
    maps.add_argument('--watch', choices=['firstblood','quarry','marchfront'], help='watch 16 native AI armies, with no player orders')
    parser.add_argument('--lead', choices=['rush','adaptive','easy'], help='personality for army one when watching')
    maps.add_argument('--delta', action='store_true', help='fight a 1v1 commander battle on the resource-rich Delta')
    maps.add_argument('--quarry', action='store_true', help='8v8 race to control sixteen extractors')
    rules = parser.add_mutually_exclusive_group()
    rules.add_argument('--march', action='store_true', help='use the shared commander walk cycle on Basin or Front')
    rules.add_argument('--rally', action='store_true', help='commanders hold fire for 35 seconds on Basin or 20 on Front')
    maps.add_argument('--front', action='store_true', help='play 8v8 on Front with seven Rush allies per side')
    parser.add_argument('--allies', choices=['adaptive', 'rush', 'easy'], help='add a native AI teammate to each side')
    parser.add_argument('--style', choices=['charge','builder','armor','mining'])
    parser.add_argument('--seed', type=int)
    parser.add_argument('--factions', nargs=2, choices=[1,2], type=int, default=(1,2))
    parser.add_argument('--reference', type=Path, default=ROOT.parent/'game')
    parser.add_argument('--no-open', action='store_true')
    parser.add_argument('--port', type=int, default=0)
    parser.add_argument('--last', type=int, default=6000)
    parser.add_argument('--pace', type=int, default=100)
    args = parser.parse_args()
    if args.lead and not args.watch:
        parser.error('--lead requires --watch')
    if args.opponent and (args.style or not (args.quarry or args.march)):
        parser.error('--opponent requires --quarry or --march without pilot options')
    if args.watch:
        if args.bot or args.style or args.rally or args.march or 'd' in args.pair:
            parser.error('Native AI matches use ii, rr, ir or ri and no player controls or other rules')
        args.quarry = args.watch == 'quarry'
        args.front = not args.quarry
        args.march = args.watch == 'marchfront'
        args.lead = args.lead or args.allies or ('adaptive' if args.quarry else 'rush')
    if args.seed is None:
        args.seed = 91 if args.quarry and (args.opponent or args.watch) else 127
    if (args.rally or args.march) and (args.quarry or 'd' in args.pair):
        parser.error('Rally and March require Basin or Front and stock geometry on reference seats')
    if args.allies == 'easy' and not (args.quarry or args.watch or (args.march and args.opponent == 'easy')):
        parser.error('Easy allies require Quarry, spectator mode or an Easy opponent on March')
    if args.style == 'armor' and (args.front or args.allies):
        parser.error('Armor pilots use the two-player valley layout')
    if args.delta:
        if args.style or args.allies or args.march or args.rally or 'd' in args.pair:
            parser.error('Delta Duel has its own 1v1 rules and pilot strategy. Use ii, ir, ri or rr.')
        args.style = 'delta'
    elif args.quarry:
        if 'd' in args.pair or args.style not in (None, 'mining'):
            parser.error('Quarry uses the original geometry on reference seats and mining pilots')
        args.style = 'mining'
    elif args.style == 'mining':
        parser.error('Mining pilots require --quarry')
    else:
        args.style = args.style or 'charge'
    if args.front or args.quarry:
        args.allies = args.allies or 'rush'
    if not (ROOT/'node_modules/three/build/three.module.js').is_file():
        parser.error('Install Three.js with npm ci first')
    if args.pace < 1 or args.last < 1:
        parser.error('Use a positive tick limit and pace')
    bots = {i: args.style for i in range(2) if args.bot in ('both',str(i+1))}
    windows = PlayerWindows(not args.no_open, args.port, bots, args.allies, args.front, args.quarry,
                            args.rally, args.march, delta=args.delta, watch=args.watch, lead=args.lead, opponent=args.opponent)
    try:
        inits = [(ROOT if role == 'i' else args.reference) / 'bin/SupComDataPath.lua' for role in args.pair]
        scenario = args.watch or battlefield(args.front, args.quarry, args.rally, args.march, args.delta)
        run = play(ROOT/'.runs/basin-peer', inits, scenario, last=args.last, pace=args.pace,
             timeout=60 + args.last*args.pace/500, negotiate=args.pair[0] != args.pair[1], controls=None if args.watch else windows,
             watch=args.lead, observer=windows if args.watch else None, opponent=args.opponent,
             bots=14 if args.front or args.quarry else 2 if args.allies else 0, personality=args.allies or 'adaptive',
             duel='d' in args.pair, seed=args.seed, factions=args.factions)
        report = json.loads((run/'report.json').read_bytes())
        windows.verify_bots(run, report)
        if report['ended']:
            windows.finish(report)
    except KeyboardInterrupt:
        print('Stopped the local session.')
    finally:
        windows.close()
