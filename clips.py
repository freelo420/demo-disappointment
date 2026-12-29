"""List kill clips in a demo so a later run is not tied to one hardcoded round."""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent / "lib"))
from demoparser2 import DemoParser

from doors import clip, demo_path

ROOT = Path(__file__).resolve().parent


def kill_clips(demo: Path, steam_id: str, before=5 * 64, after=2 * 64):
    parser = DemoParser(str(demo))
    header = parser.parse_header()
    deaths = parser.parse_event("player_death")
    starts = [int(tick) for tick in parser.parse_event("round_freeze_end").tick.tolist()]
    halves = [int(tick) for tick in parser.parse_event("round_announce_match_start").tick.tolist()]
    rows = deaths[deaths.attacker_steamid.astype(str) == str(steam_id)].sort_values("tick")
    clips = []
    for row in rows.itertuples():
        tick = int(row.tick)
        half = max((start for start in halves if start <= tick), default=0)
        round_number = sum(half <= start <= tick for start in starts)
        clips.append(
            {
                "map": header.get("map_name"),
                "steamId": str(steam_id),
                "round": round_number,
                "start": tick - before,
                "end": tick + after,
                "tick": tick,
                "victim": str(getattr(row, "user_name", "")),
                "weapon": str(getattr(row, "weapon", "")),
            }
        )
    return clips


def main():
    spec = clip()
    demo = Path(sys.argv[1]) if len(sys.argv) > 1 else demo_path(spec["demo"])
    steam = sys.argv[2] if len(sys.argv) > 2 else spec["steamId"]
    found = kill_clips(demo, steam)
    print(json.dumps(found, indent=2))
    print(f"{len(found)} kill clips", file=sys.stderr)


if __name__ == "__main__":
    main()
