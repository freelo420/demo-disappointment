import json
import math
from pathlib import Path

from doors import attach_keys, clip, export_stem, map_doors, nearest, unwrap

ROOT = Path(__file__).resolve().parent


def test_cache_has_one_rotating_door():
    doors = map_doors("de_cache")
    assert len(doors) == 1
    door = doors[0]
    assert door["classname"] == "prop_door_rotating"
    assert door["origin"] == [204.0, 2046.0, 1688.0]
    assert door["model"].endswith("ch2_door_001.vmdl")
    assert door["bounds"]["high"][2] - door["bounds"]["low"][2] > 100


def test_unwrap_keeps_a_swing_continuous():
    assert unwrap(190, 170) == 190
    assert unwrap(-170, 170) == 190
    assert unwrap(10, 350) == 370


def test_keys_follow_the_nearest_spawn():
    doors = [{"origin": [204.0, 2046.0, 1688.0], "keys": []}]
    attach_keys(
        doors,
        [
            {"id": 7, "tick": 100, "x": 204.0, "y": 2046.0, "z": 1688.0, "yaw": 0.0, "deleted": False},
            {"id": 7, "tick": 140, "x": 210.0, "y": 2000.0, "z": 1688.0, "yaw": 90.0, "deleted": False},
            {"id": 7, "tick": 141, "x": 210.0, "y": 2000.0, "z": 1688.0, "yaw": 90.0, "deleted": False},
        ],
    )
    assert doors[0]["keys"][0] == [100, 0.0]
    assert doors[0]["keys"][-1][1] == 90.0
    assert nearest(doors, 204.2, 2046.1, 1688.0) == 0


def test_clip_still_points_at_the_donk_round():
    spec = clip()
    assert spec["map"] == "de_cache"
    assert spec["start"] < spec["end"]
    payload = json.loads((ROOT / "omar/web/local/doors.json").read_text(encoding="utf-8")) if (ROOT / "omar/web/local/doors.json").is_file() else None
    if payload:
        assert payload["doors"]
        keys = payload["doors"][0]["keys"]
        assert keys, "door keys missing; run python doors.py"
        opened = [yaw for tick, yaw in keys if spec["start"] <= tick <= spec["end"]]
        start_yaw = next(yaw for tick, yaw in keys if tick <= spec["start"])
        assert opened, "clip has no door samples"
        assert max(abs(yaw - start_yaw) for yaw in opened) > 20 or abs(start_yaw) > 20


def test_viewer_swings_the_demo_yaw_and_cuts_the_baked_door():
    source = (ROOT / "omar/web/doors.js").read_text(encoding="utf-8")
    assert "yawAt(item.door, tick) * Math.PI / 180" in source
    assert "+ 90" not in source
    assert "cutClosed" in source
    assert "painted_concrete_001_color_psd_741d561b.png" in source


def test_export_name_follows_the_clip_label():
    assert export_stem({"label": "donk", "map": "de_cache", "steamId": "1"}) == "donk-Cache"
    assert export_stem({"label": "other", "map": "de_mirage", "steamId": "1"}) == "other-de_mirage"


if __name__ == "__main__":
    test_cache_has_one_rotating_door()
    test_unwrap_keeps_a_swing_continuous()
    test_keys_follow_the_nearest_spawn()
    test_clip_still_points_at_the_donk_round()
    test_viewer_swings_the_demo_yaw_and_cuts_the_baked_door()
    test_export_name_follows_the_clip_label()
    print("ok")
