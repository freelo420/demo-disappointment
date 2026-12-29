"""Build local/doors.json: map door spawns plus the demo's swing keys."""
from __future__ import annotations

import json
import math
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "omar" / "web"
LOCAL = WEB / "local"
VRF = ROOT / "tools" / "Source2Viewer-CLI.exe"
KEYS = ROOT / "tools" / "door-keys" / "target" / "release" / "door-keys.exe"
INCH = 0.0254
DOOR_CLASS = {"prop_door_rotating", "func_door_rotating", "func_door"}
GAME = Path(os.environ.get("CS2_CONTENT", r"CS2_GAME\csgo"))


def clip():
    return json.loads((ROOT / "clip.json").read_text(encoding="utf-8"))


def export_stem(spec=None):
    spec = spec or clip()
    label = spec.get("label") or str(spec["steamId"])
    place = "Cache" if spec.get("map") == "de_cache" else spec.get("map", "map")
    return f"{label}-{place}"


def demo_path(spec: str) -> Path:
    if "*" in spec or "?" in spec:
        folder, pattern = spec.replace("\\", "/").rsplit("/", 1)
        base = Path.home() / folder if folder == "Downloads" else Path(folder)
        return next(base.glob(pattern))
    path = Path(spec)
    return path if path.is_absolute() else ROOT / path


def parse_entities(text: str) -> list[dict]:
    entities = []
    for block in re.split(r"====\d+====", text)[1:]:
        values = {}
        for key, raw in re.findall(r"^(\S+)\s+(.*)$", block, re.M):
            if key.startswith("@"):
                continue
            values[key] = raw.strip().strip('"')
        if values:
            entities.append(values)
    return entities


def numbers(text: str) -> list[float]:
    return [float(part) for part in re.findall(r"[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?", text)]


def dump_entities(map_name: str) -> str:
    out = WEB / "cache-ents"
    vents = out / "maps" / map_name / "entities" / "default_ents.vents"
    vpk = GAME / "maps" / f"{map_name}.vpk"
    if not vents.is_file() or vents.stat().st_mtime < vpk.stat().st_mtime:
        subprocess.run(
            [str(VRF), "-i", str(vpk), "-f", f"maps/{map_name}/entities/default_ents.vents_c", "-o", str(out), "-d"],
            check=True,
        )
    return vents.read_text(encoding="utf-8", errors="replace")


def export_model(model: str) -> Path:
    """Export a door model with its colour maps, then publish it for the viewer."""
    rel = model.replace("resource_name:", "").strip().strip('"')
    out = WEB / "cache-ents"
    glb = out / Path(rel).with_suffix(".glb")
    stamp = glb.with_suffix(".materials")
    if not glb.is_file() or not stamp.is_file():
        subprocess.run(
            [
                str(VRF), "-i", str(GAME / "pak01_dir.vpk"), "-f", rel + "_c", "-o", str(out),
                "--gltf_export_format", "glb", "--gltf_export_materials", "--gltf_textures_adapt",
                "--game", str(GAME / "gameinfo.gi"),
            ],
            check=True,
        )
        stamp.write_text("ok", encoding="utf-8")
    published = LOCAL / "door"
    published.mkdir(parents=True, exist_ok=True)
    target = published / glb.name
    target.write_bytes(glb.read_bytes())
    data = glb.read_bytes()
    json_len = int.from_bytes(data[12:16], "little")
    gltf = json.loads(data[20 : 20 + json_len])
    for image in gltf.get("images") or []:
        uri = image.get("uri")
        if not uri:
            continue
        source = glb.parent / uri
        if source.is_file():
            (published / Path(uri).name).write_bytes(source.read_bytes())
    return glb


def model_bounds(model: str) -> dict:
    """Source-space local bounds of a door model, from a Source2Viewer glTF export."""
    rel = model.replace("resource_name:", "").strip().strip('"')
    out = WEB / "cache-ents"
    glb = export_model(model)
    data = glb.read_bytes()
    json_len = int.from_bytes(data[12:16], "little")
    gltf = json.loads(data[20 : 20 + json_len])
    blob_at = 20 + json_len
    blob_len = int.from_bytes(data[blob_at : blob_at + 4], "little")
    body = data[blob_at + 8 : blob_at + 8 + blob_len]
    acc = next(item for item in gltf["accessors"] if item.get("type") == "VEC3" and "min" in item)
    view = gltf["bufferViews"][acc["bufferView"]]
    start = (view.get("byteOffset") or 0) + (acc.get("byteOffset") or 0)
    xs, ys, zs = [], [], []
    for i in range(acc["count"]):
        gx, gy, gz = __import__("struct").unpack_from("<fff", body, start + i * 12)
        # Source2Viewer glTF metres: (X, Z, -Y) from Source inches.
        xs.append(gx / INCH)
        ys.append(-gz / INCH)
        zs.append(gy / INCH)
    pad = 1.5
    return {
        "low": [min(xs) - pad, min(ys) - pad, min(zs) - pad],
        "high": [max(xs) + pad, max(ys) + pad, max(zs) + pad],
    }


def map_doors(map_name: str) -> list[dict]:
    doors = []
    for entity in parse_entities(dump_entities(map_name)):
        if entity.get("classname") not in DOOR_CLASS:
            continue
        origin = numbers(entity.get("origin", "0 0 0"))
        angles = numbers(entity.get("angles", "0 0 0"))
        model = entity.get("model", "")
        tint = numbers(entity.get("rendercolor", "255 255 255"))
        rel = model.replace("resource_name:", "").strip().strip('"')
        doors.append(
            {
                "classname": entity["classname"],
                "origin": origin[:3],
                "angles": (angles + [0, 0, 0])[:3],
                "model": rel,
                "modelUrl": f"/door/{Path(rel).with_suffix('.glb').name}" if rel else "",
                "tint": (tint + [255, 255, 255])[:3],
                "distance": float(entity.get("distance", 90) or 90),
                "bounds": model_bounds(model) if model else {"low": [-8, -64, -2], "high": [8, 8, 114]},
            }
        )
    return doors


def ensure_keys_tool() -> Path:
    if KEYS.is_file():
        return KEYS
    cargo = next((path for path in [
        Path.home() / ".cargo" / "bin" / "cargo.exe",
        Path(r"C:\Program Files\Rust stable MSVC 1.101\bin\cargo.exe"),
    ] if path.is_file()), None)
    if cargo is None:
        raise SystemExit("door-keys.exe is missing and cargo is not installed")
    subprocess.run([str(cargo), "build", "--release"], cwd=ROOT / "tools" / "door-keys", check=True)
    return KEYS


def demo_keys(demo: Path) -> list[dict]:
    tool = ensure_keys_tool()
    raw = subprocess.check_output([str(tool), str(demo)], text=True)
    return json.loads(raw)["doors"]


def nearest(doors: list[dict], x: float, y: float, z: float) -> int | None:
    best, index = 4.0, None
    for i, door in enumerate(doors):
        ox, oy, oz = door["origin"]
        dist = math.dist((x, y, z), (ox, oy, oz))
        if dist < best:
            best, index = dist, i
    return index


def attach_keys(doors: list[dict], records: list[dict]) -> None:
    for door in doors:
        door["keys"] = []
    by_id: dict[int, list[dict]] = {}
    for record in records:
        if record.get("deleted") or not all(math.isfinite(record[axis]) for axis in "xyz"):
            continue
        by_id.setdefault(record["id"], []).append(record)
    for group in by_id.values():
        first = group[0]
        index = nearest(doors, first["x"], first["y"], first["z"])
        if index is None:
            continue
        keys = doors[index]["keys"]
        for record in group:
            yaw = record["yaw"]
            if keys and abs(unwrap(yaw, keys[-1][1]) - keys[-1][1]) < 0.05:
                continue
            keys.append([record["tick"], unwrap(yaw, keys[-1][1]) if keys else yaw])


def unwrap(yaw: float, previous: float) -> float:
    return yaw - 360 * round((yaw - previous) / 360)


def main() -> None:
    spec = clip()
    demo = demo_path(spec["demo"])
    doors = map_doors(spec["map"])
    attach_keys(doors, demo_keys(demo))
    payload = {"map": spec["map"], "doors": doors}
    LOCAL.mkdir(parents=True, exist_ok=True)
    (LOCAL / "doors.json").write_text(json.dumps(payload), encoding="utf-8")
    print(f"{len(doors)} doors, {sum(len(door['keys']) for door in doors)} keys")
    for door in doors:
        print(door["classname"], door["origin"], "keys", len(door["keys"]), "first", door["keys"][:3], "last", door["keys"][-3:])


if __name__ == "__main__":
    sys.exit(main())
