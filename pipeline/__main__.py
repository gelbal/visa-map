# ABOUTME: Command line entry point: `python -m pipeline fetch` or `python -m pipeline build`.
# ABOUTME: fetch refreshes data/raw from the pinned sources; build writes public/data and needs no network.
import argparse

from pipeline import export, fetch

COMMANDS = {"fetch": fetch.fetch_all, "build": export.build}

if __name__ == "__main__":
    parser = argparse.ArgumentParser(prog="python -m pipeline")
    parser.add_argument("command", choices=COMMANDS)
    COMMANDS[parser.parse_args().command]()
