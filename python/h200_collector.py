#!/usr/bin/env python3
"""Read-only GPU telemetry for the QHUB:R dashboard.

Writes utilization, power and temperature to data/h200.json every few seconds.
It never changes a GPU setting, and it records no host names, serials or users.

    pip install nvidia-ml-py
    python python/h200_collector.py --serve              real GPUs
    python python/h200_collector.py --serve --virtual    virtual GPUs (vGPU)

--serve also shows the website at http://127.0.0.1:8000, on this machine only.
"""
import argparse, functools, http.server, json, os, threading, time
from datetime import datetime, timezone
from pathlib import Path

import pynvml

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "data" / "h200.json"


def ask(fn, *args):
    """Virtual and partitioned (MIG) GPUs do not report every value."""
    try:
        return fn(*args)
    except pynvml.NVMLError:
        return None


def read(all_gpus):
    gpus = []
    for i in range(pynvml.nvmlDeviceGetCount()):
        h = pynvml.nvmlDeviceGetHandleByIndex(i)
        name = pynvml.nvmlDeviceGetName(h)
        name = name.decode() if isinstance(name, bytes) else name
        if not all_gpus and "H200" not in name:
            continue
        util = ask(pynvml.nvmlDeviceGetUtilizationRates, h)
        power = ask(pynvml.nvmlDeviceGetPowerUsage, h)
        gpus.append({
            "name": name,
            "utilization_pct": None if util is None else util.gpu,
            "power_w": None if power is None else power / 1000,
            "temperature_c": ask(pynvml.nvmlDeviceGetTemperature, h, pynvml.NVML_TEMPERATURE_GPU),
        })
    return gpus


def write(gpus, source):
    data = {"source": source, "updated": datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z"), "gpus": gpus}
    tmp = OUT.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=1))
    os.replace(tmp, OUT)


def main():
    p = argparse.ArgumentParser(description="Read-only H200 telemetry")
    p.add_argument("--serve", action="store_true", help="also serve the website on this machine")
    p.add_argument("--virtual", action="store_true", help="label the GPUs as virtual")
    p.add_argument("--all-gpus", action="store_true", help="include GPUs that are not H200s")
    p.add_argument("--interval", type=float, default=5)
    p.add_argument("--port", type=int, default=8000)
    a = p.parse_args()
    pynvml.nvmlInit()
    try:
        if not read(a.all_gpus):
            raise SystemExit("No H200 found. Use --all-gpus to include other NVIDIA GPUs.")
        if a.serve:
            handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
            server = http.server.ThreadingHTTPServer(("127.0.0.1", a.port), handler)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            print(f"Dashboard: http://127.0.0.1:{a.port}")
        while True:
            write(read(a.all_gpus), "virtual" if a.virtual else "real")
            time.sleep(max(1, a.interval))
    except KeyboardInterrupt:
        pass
    finally:
        pynvml.nvmlShutdown()


if __name__ == "__main__":
    main()
