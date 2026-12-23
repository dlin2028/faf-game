"""Transport local test UDP datagrams unchanged over a private Docker stdio pipe."""

import os
import select
import socket
import struct
import subprocess
import sys
import time

LOCAL = "127.0.0.1"


def endpoint(port=0):
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    sock.bind((LOCAL, port))
    return sock


def pump(sock, engine_port, reader, writer, proc):
    try:
        _forward(sock, engine_port, reader, writer, proc)
    except (ConnectionRefusedError, BrokenPipeError):
        # The far end may still be sending acknowledgements after the
        # engine closes its port. Only accept a confirmed clean exit.
        try:
            status = proc.wait(timeout=2)
        except subprocess.TimeoutExpired:
            status = None
        if status != 0:
            raise


def _forward(sock, engine_port, reader, writer, proc):
    sock.connect((LOCAL, engine_port))
    deadline = time.monotonic() + 80
    pending = bytearray()
    while proc.poll() is None:
        if time.monotonic() > deadline:
            raise TimeoutError("UDP relay timed out")
        inputs, _, _ = select.select([sock, reader], [], [], 0.05)
        if reader in inputs:
            chunk = os.read(reader.fileno(), 65536)
            if not chunk:
                break
            pending.extend(chunk)
            while len(pending) >= 2:
                (size,) = struct.unpack_from(">H", pending)
                if len(pending) < size + 2:
                    break
                sock.send(pending[2 : size + 2])
                del pending[: size + 2]
        if sock in inputs:
            data = sock.recv(65535)
            writer.write(struct.pack(">H", len(data)) + data)
            writer.flush()


if __name__ == "__main__":

    def child_process():
        return subprocess.Popen(sys.argv[1:], stdin=subprocess.DEVNULL, stdout=sys.stderr)

    with endpoint(29000) as link, child_process() as child:
        try:
            pump(link, 29001, sys.stdin.buffer, sys.stdout.buffer, child)
            sys.exit(child.wait(timeout=5))
        finally:
            if child.poll() is None:
                child.kill()
