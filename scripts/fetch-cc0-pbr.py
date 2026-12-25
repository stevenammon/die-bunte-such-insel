#!/usr/bin/env python3
"""
Downloads genuine CC0 Poly Haven photogrammetry PBR texture sets (Diffuse + Normal + Roughness)
for our 8 primary surfaces (grass, sand, cobble, stone, rock, wood, bark, snow) AND
4 genuine CC0 Poly Haven landmark 3D models (ship_pinnace, Barrel_01, wooden_bucket_01, boulder_01),
optimizing every JPG texture cleanly to crisp 512px JPEG so mobile & GitHub Pages stay fast.
"""
import json
import os
import urllib.request
from pathlib import Path

try:
    from PIL import Image
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

ROOT = Path(__file__).resolve().parent.parent
TEX_DIR = ROOT / "public" / "textures"
PROPS_DIR = ROOT / "public" / "models" / "props"
UA = {"User-Agent": "bunte-such-insel-cc0-pbr/1.0"}

# 8 primary surface kinds -> verified Poly Haven CC0 photogrammetry scans
TEXTURE_MAP = {
    "grass": "grass_ground",
    "sand": "coast_sand_01",
    "cobble": "cobblestone_02",
    "stone": "castle_brick_01",
    "rock": "aerial_rocks_02",
    "wood": "dark_wooden_planks",
    "bark": "bark_brown_02",
    "snow": "snow_02",
}

# 4 genuine CC0 scanned environmental landmark props
PROP_MODEL_MAP = {
    "pirate_ship": "ship_pinnace",
    "oak_barrel": "Barrel_01",
    "wood_bucket": "wooden_bucket_01",
    "granite_boulder": "boulder_01",
}


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_file(url: str, dest: Path) -> None:
    if dest.exists() and dest.stat().st_size > 1024:
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as resp:
        dest.write_bytes(resp.read())


def optimize_texture(path: Path, max_dim: int = 512, quality: int = 82) -> None:
    if not HAS_PIL:
        return
    if path.suffix.lower() not in (".jpg", ".jpeg", ".png"):
        return
    try:
        with Image.open(path) as img:
            if max(img.size) > max_dim:
                img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
            if path.suffix.lower() in (".jpg", ".jpeg"):
                img.convert("RGB").save(path, format="JPEG", quality=quality, optimize=True)
            else:
                img.save(path, optimize=True)
    except Exception as exc:
        print(f"  [warn] optimize {path.name}: {exc}")


def pick_channel_url(meta: dict, candidates: list[str]) -> str | None:
    for key in candidates:
        block = meta.get(key)
        if not isinstance(block, dict):
            continue
        res1k = block.get("1k")
        if not isinstance(res1k, dict):
            continue
        for fmt in ("jpg", "png"):
            if fmt in res1k and isinstance(res1k[fmt], dict) and res1k[fmt].get("url"):
                return res1k[fmt]["url"]
    return None


def main() -> None:
    TEX_DIR.mkdir(parents=True, exist_ok=True)
    PROPS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Fetch 8 CC0 Photogrammetry PBR texture sets
    tex_manifest: dict[str, dict[str, str]] = {}
    for kind, asset_id in TEXTURE_MAP.items():
        print(f"[TEX] {kind} -> {asset_id} ...")
        meta = fetch_json(f"https://api.polyhaven.com/files/{asset_id}")
        diff_url = pick_channel_url(meta, ["Diffuse", "diffuse", "col"])
        nor_url = pick_channel_url(meta, ["nor_gl", "Normal"])
        rough_url = pick_channel_url(meta, ["Rough", "roughness", "arm"])

        if not diff_url:
            print(f"  [skip] no diffuse for {asset_id}")
            continue

        entry: dict[str, str] = {}
        kind_dir = TEX_DIR / kind

        diff_name = f"{kind}_diff.jpg"
        diff_dest = kind_dir / diff_name
        download_file(diff_url, diff_dest)
        optimize_texture(diff_dest, max_dim=512, quality=84)
        entry["map"] = f"./textures/{kind}/{diff_name}"

        if nor_url:
            nor_name = f"{kind}_nor.jpg"
            nor_dest = kind_dir / nor_name
            download_file(nor_url, nor_dest)
            optimize_texture(nor_dest, max_dim=512, quality=86)
            entry["normalMap"] = f"./textures/{kind}/{nor_name}"

        if rough_url:
            rough_name = f"{kind}_rough.jpg"
            rough_dest = kind_dir / rough_name
            download_file(rough_url, rough_dest)
            optimize_texture(rough_dest, max_dim=512, quality=80)
            entry["roughnessMap"] = f"./textures/{kind}/{rough_name}"

        tex_manifest[kind] = entry

    (TEX_DIR / "manifest.json").write_text(
        json.dumps(tex_manifest, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote public/textures/manifest.json ({len(tex_manifest)} PBR scans)")

    # 2. Fetch 4 CC0 Landmark 3D Models
    props_manifest: dict[str, str] = {}
    for prop_key, asset_id in PROP_MODEL_MAP.items():
        print(f"[PROP] {prop_key} -> {asset_id} ...")
        meta = fetch_json(f"https://api.polyhaven.com/files/{asset_id}")
        gltf_info = meta.get("gltf", {}).get("1k", {}).get("gltf", {})
        gltf_url = gltf_info.get("url")
        if not gltf_url:
            print(f"  [skip] no 1k glTF for {asset_id}")
            continue

        prop_dir = PROPS_DIR / asset_id
        gltf_name = os.path.basename(gltf_url)
        download_file(gltf_url, prop_dir / gltf_name)

        for rel_path, inc_info in gltf_info.get("include", {}).items():
            inc_url = inc_info.get("url")
            if not inc_url:
                continue
            inc_dest = prop_dir / rel_path
            download_file(inc_url, inc_dest)
            optimize_texture(inc_dest, max_dim=512, quality=82)

        props_manifest[prop_key] = f"./models/props/{asset_id}/{gltf_name}"

    (PROPS_DIR / "manifest.json").write_text(
        json.dumps(props_manifest, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote public/models/props/manifest.json ({len(props_manifest)} props, PIL={HAS_PIL})")


if __name__ == "__main__":
    main()
