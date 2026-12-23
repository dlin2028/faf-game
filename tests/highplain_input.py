"""End-to-end input check on an isolated two-seat scenario with Switchyard units."""

import argparse
from contextlib import ExitStack
import json
import os
from pathlib import Path
import re
import shutil
import socket
import struct
import subprocess
import tempfile
import time


def scenario(project, work):
    root = work / "highplain"
    root.mkdir()
    (work / "init.lua").write_text('path = {{dir = InitFileDir .. "/lua", mountpoint = "/lua"}}\n')
    (work / "lua").symlink_to(project / "lua")
    (work / "match.lua").write_text((project / "spec/launch.lua").read_text().replace("switchyard", "highplain"))
    for suffix in [".scmap", "_save.lua"]:
        shutil.copyfile(project / f"maps/switchyard/switchyard{suffix}", root / f"highplain{suffix}")
    (root / "highplain_scenario.lua").write_text("""
ScenarioInfo = {
    name="Input test", type="skirmish", size={128,128},
    map="/maps/highplain/highplain.scmap", script="/maps/highplain/highplain_script.lua",
    save="/maps/highplain/highplain_save.lua",
    Configurations={standard={teams={{name="FFA",armies={"ARMY_1","ARMY_2"}}},customprops={}}},
}
""")
    (root / "highplain_script.lua").write_text("""
function OnPopulate()
    for side = 1, 2 do
        local x = 18 + 92 * (side-1)
        local army = "ARMY_" .. side
        SetArmyStart(army, x, 64)
        for lane=1,3 do
            CreateUnitHPR("sy_runner", army, x, 2, lane * 32, 0, 0, 0)
        end
    end
end
function OnStart()
    ForkThread(function()
        while GetGameTick() < 210 do coroutine.yield(1) end
        Sync.GameEnded = true
        EndGame()
    end)
end
""")
    (root / "highplain_orders.lua").write_text("""
function DoCallback(name, args, selected)
    assert(name == "HighPlainOrder")
    local owner = GetCurrentCommandSource()
    assert(owner == 1 or owner == 2)
    assert((args.op == 7 and selected == nil) or (args.op ~= 7 and type(selected) == "table"))
    local count = 0
    if selected then
        for i, unit in pairs(selected) do
            assert(unit:GetArmy() == owner)
            count = count + 1
        end
    end
    LOG("INPUT " .. owner .. " " .. args.op .. " " .. args.x .. " " .. args.z ..
        " " .. args.target .. " " .. args.option .. " " .. count)
    if args.op == 6 and count == 1 then
        IssueMove(selected, {args.x, 2, args.z})
    end
end
""")


def packet(op, ids, x=64, z=96, target=0xffffffff, option=0):
    return struct.pack(f"<IIIffI{len(ids)}I", op, len(ids), target, x, z, option, *ids)


def wait_view(process, folder, beat):
    path = folder / "view"
    deadline = time.monotonic() + 15
    while process.poll() is None and time.monotonic() < deadline:
        if path.exists():
            for row in path.read_bytes().splitlines(keepends=True)[-2:]:
                if row.endswith(b"\n"):
                    state = json.loads(row)
                    if state.get("beat", -1) >= beat and len(state["own"]) == 3:
                        return [unit[0] for unit in state["own"]]
        time.sleep(0.002)
    raise RuntimeError(f"No observation at beat {beat} in {folder}")


def verify(folder, seat, ids, digests):
    a, b, c = ids[seat]
    expected = []
    for i in (0, 1):
        for op in range(3, 9):
            target = ids[1-i][0] if op == 3 else -1
            count = {4: 2, 7: 0}.get(op, 1)
            expected.append(f"{i+1} {op} 64 96 {target} {100+op} {count}")
    for stage, console, view in [("live", "console", "view"), ("replay", "replay-console", "replay-view")]:
        output = (folder / console).read_text()
        if "game-over=True desync-reports=0 digests=212" not in output or "crash=False" not in output:
            raise ValueError(output)
        if (folder / f"{stage}.txt").read_bytes() != digests:
            raise ValueError(f"{stage} digests diverged on seat {seat}")
        log = (folder / f"{stage}.log").read_text()
        actual = re.findall(r"^info: INPUT (.*)$", log, re.M)
        if sorted(actual) != sorted(expected) or re.search(r"Failed to run|stack traceback|^error:", log, re.M):
            raise ValueError(f"Unexpected {stage} callbacks on seat {seat}: {actual}")
        samples = [json.loads(row) for row in (folder / view).read_text().splitlines()]
        orders = [cmd for sample in samples for cmd in sample.get("cmds", [])]
        native = [(cmd["type"], cmd["units"], cmd["clear"]) for cmd in orders if cmd["op"] == "issue"]
        if len(orders) != 9 or native != [("Move", [a, b], 1), ("Stop", [a], 1), ("Patrol", [b], 1)]:
            raise ValueError(f"Unexpected {stage} commands on seat {seat}: {orders}")
        callbacks = [cmd["units"] for cmd in orders if cmd.get("name") == "HighPlainOrder"]
        if callbacks != [[c], [a, b], [c], [c], [], [c]]:
            raise ValueError(f"Unexpected {stage} selections on seat {seat}: {callbacks}")
        positions = [row for sample in samples for row in sample.get("own", []) if row[0] == c]
        if abs(positions[-1][2] - 64) > 5 or abs(positions[-1][4] - 96) > 5:
            raise ValueError(f"Callback move never reached its target on seat {seat}")


def check(project, engine, work):
    scenario(project, work)
    env = {k: v for k, v in os.environ.items() if not k.startswith("SWITCHYARD_")}
    common = [engine, "/init", work / "init.lua", "/notelemetry", "/prefs", "probe.prefs",
              "--extra-map", work / "highplain", "--checksum-period", "1", "--bot-obs-every", "1"]
    match = str(work / "match.lua")
    mismatch = subprocess.run(
        [*common, "--live-match", match, "--live-uid", "101", "--live-signal-dir", work / "bad"],
        env={**env, "HOME": str(work), "SWITCHYARD_HIGHPLAIN": str(work / "other.lua")},
        cwd=work, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=10)
    if mismatch.returncode == 0 or "SWITCHYARD_HIGHPLAIN requires" not in mismatch.stdout:
        raise ValueError(f"Bad match path was not rejected: {mismatch.stdout}")
    jobs = []
    with ExitStack() as stack:
        for seat in (0, 1):
            folder = work / str(seat)
            folder.mkdir()
            writer, reader = socket.socketpair(socket.AF_UNIX, socket.SOCK_DGRAM)
            stack.callback(writer.close)
            args = [*common, "/log", "live.log", "--live-match", match, "--live-uid", str(101+seat),
                    "--live-bind", "127.0.0.1", "--live-signal-dir", work / "signal", "--pace", "12",
                    "--focus", str(seat), "--bot-obs", "view", "--digests", "live.txt",
                    "--order-log", "orders.csv", "--record", folder / "run.scfareplay"]
            with reader, (folder / "console").open("wb") as console:
                child = {**env, "HOME": str(folder), "SWITCHYARD_FD": str(reader.fileno()),
                         "SWITCHYARD_HIGHPLAIN": match}
                process = subprocess.Popen(args, env=child, cwd=folder, stdout=console,
                                           stderr=subprocess.STDOUT, pass_fds=(reader.fileno(),))
            stack.callback(process.wait)
            stack.callback(process.terminate)
            jobs.append((process, folder, writer))
        ids = [wait_view(p, f, 3) for p, f, _ in jobs]
        for seat, (_, _, writer) in enumerate(jobs):
            a, b, c = ids[seat]
            other = ids[1-seat][0]
            writer.send(packet(0, [a, b], x=64, z=44))
            for invalid in [packet(0, []), packet(9, [a]), packet(3, [a, other]),
                            packet(4, [a, a]), packet(5, [a], x=float("nan")),
                            packet(6, [c], z=2049), packet(7, [])[:-1], packet(8, [a])+b"!",
                            packet(0, [a]*129), struct.pack("=Iff", c, 10, 10)]:
                writer.send(invalid)
            for op in range(3, 9):
                selected = [] if op == 7 else ([a, b] if op == 4 else [c])
                writer.send(packet(op, selected, target=other if op==3 else 0xffffffff, option=op+100))
        for seat, (process, folder, writer) in enumerate(jobs):
            wait_view(process, folder, 28)
            writer.send(packet(1, ids[seat][:1]))
            writer.send(packet(2, ids[seat][1:2], z=64))
        for process, folder, _ in jobs:
            if process.wait(timeout=20):
                raise RuntimeError((folder / "console").read_text())

    reference = (work / "0/live.txt").read_bytes()
    if [int(row.split()[0]) for row in reference.splitlines()] != list(range(212)):
        raise ValueError("Incomplete digest sequence")
    for seat in (0, 1):
        folder = work / str(seat)
        args = [*common, "/log", "replay.log", "--replay", folder / "run.scfareplay",
                "--focus", str(seat), "--digests", "replay.txt", "--bot-obs", "replay-view"]
        with (folder / "replay-console").open("wb") as output:
            subprocess.run(args, cwd=folder, env={**env, "HOME": str(folder)}, timeout=20,
                           stdout=output, stderr=subprocess.STDOUT, check=True)
        verify(folder, seat, ids, reference)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", type=Path, default=Path.cwd())
    parser.add_argument("--engine", type=Path, default=Path(".local/yard-headless"))
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(dir=args.engine.resolve().parent) as scratch:
        check(args.project.resolve(), args.engine.resolve(), Path(scratch))
    print("All nine input types passed on both live peers and both replays.")
