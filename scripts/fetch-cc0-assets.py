#!/usr/bin/env python3
"""
Downloads genuine CC0 Poly Haven 1k HDRIs (for physically accurate IBL lighting)
and CC0 Poly Haven PBR glTF 3D models, optimizes model textures to crisp 512px
JPEGs for fast mobile/GitHub Pages loading, and updates `public/hdri/manifest.json`
and `public/models/manifest.json`.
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
HDRI_DIR = ROOT / "public" / "hdri"
MODELS_DIR = ROOT / "public" / "models"
UA = {"User-Agent": "bunte-such-insel-cc0-fetcher/1.0"}

HDRI_MAP = {
    "island": "kloofendal_48d_partly_cloudy_puresky",
    "pirate": "small_harbor_01",
    "forest": "ahornsteig",
    "alps": "horn-koppe_snow",
    "castle": "teutonic_castle_moat",
    "farm": "alps_field",
    "dino": "ahornsteig",
}

MODEL_MAP = {
    "duck": {"asset": "rubber_duck_toy", "rotY": 0.4},
    "ball": {"asset": "football", "rotY": 0.0},
    "flower": {"asset": "dandelion_01", "rotY": 0.0},
    "chest": {"asset": "treasure_chest", "rotY": 0.0},
    "compass": {"asset": "seadogs_compass", "rotY": 0.25},
    "shell": {"asset": "lambis_shell", "rotY": 0.3},
    "lantern": {"asset": "Lantern_01", "rotY": 0.0},
    "spellbook": {"asset": "decorative_book_set_01", "rotY": 0.35},
    "binoculars": {"asset": "binoculars", "rotY": 0.2},
    "sword": {"asset": "antique_estoc", "rotY": 0.2},
    "goblet": {"asset": "brass_goblets", "rotY": 0.0},
    "horse": {"asset": "horse_statue_01", "rotY": 0.3},
    "strawhat": {"asset": "fishermans_hat", "rotY": 0.15},
    "milkcan": {"asset": "metal_jug", "rotY": 0.1},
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
        data = resp.read()
    dest.write_bytes(data)


def optimize_texture(path: Path, max_dim: int = 512) -> None:
    if not HAS_PIL:
        return
    if path.suffix.lower() not in (".jpg", ".jpeg", ".png"):
        return
    try:
        with Image.open(path) as img:
            if max(img.size) > max_dim:
                img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
            if path.suffix.lower() in (".jpg", ".jpeg"):
                img.convert("RGB").save(path, format="JPEG", quality=82, optimize=True)
            else:
                img.save(path, optimize=True)
    except Exception as exc:
        print(f"  [warn] could not optimize {path.name}: {exc}")


def main() -> None:
    HDRI_DIR.mkdir(parents=True, exist_ok=True)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Fetch CC0 1k HDRIs
    hdri_manifest: dict[str, str] = {}
    downloaded_hdris: dict[str, str] = {}
    for world_id, asset_id in HDRI_MAP.items():
        if asset_id in downloaded_hdris:
            hdri_manifest[world_id] = downloaded_hdris[asset_id]
            continue
        meta = fetch_json(f"https://api.polyhaven.com/files/{asset_id}")
        hdr_info = meta.get("hdri", {}).get("1k", {}).get("hdr", {})
        url = hdr_info.get("url")
        if not url:
            print(f"[skip] No 1k HDR for {asset_id}")
            continue
        fname = f"{asset_id}_1k.hdr"
        dest = HDRI_DIR / fname
        print(f"[HDRI] {world_id} -> {fname} ...")
        download_file(url, dest)
        rel = f"./hdri/{fname}"
        downloaded_hdris[asset_id] = rel
        hdri_manifest[world_id] = rel

    (HDRI_DIR / "manifest.json").write_text(
        json.dumps(hdri_manifest, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote public/hdri/manifest.json ({len(hdri_manifest)} worlds)")

    # 2. Fetch CC0 PBR glTF models
    model_manifest: dict[str, dict] = {}
    for obj_id, cfg in MODEL_MAP.items():
        asset_id = cfg["asset"]
        meta = fetch_json(f"https://api.polyhaven.com/files/{asset_id}")
        gltf_info = meta.get("gltf", {}).get("1k", {}).get("gltf", {})
        gltf_url = gltf_info.get("url")
        if not gltf_url:
            print(f"[skip] No 1k glTF for {asset_id}")
            continue

        model_dir = MODELS_DIR / asset_id
        gltf_name = os.path.basename(gltf_url)
        gltf_dest = model_dir / gltf_name
        print(f"[GLTF] {obj_id} -> {asset_id}/{gltf_name} ...")
        download_file(gltf_url, gltf_dest)

        for rel_path, inc_info in gltf_info.get("include", {}).items():
            inc_url = inc_info.get("url")
            if not inc_url:
                continue
            inc_dest = model_dir / rel_path
            download_file(inc_url, inc_dest)
            optimize_texture(inc_dest, max_dim=512)

        model_manifest[obj_id] = {
            "url": f"./models/{asset_id}/{gltf_name}",
            "rotY": cfg.get("rotY", 0),
        }

    (MODELS_DIR / "manifest.json").write_text(
        json.dumps(model_manifest, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Wrote public/models/manifest.json ({len(model_manifest)} models, PIL={HAS_PIL})")


if __name__ == "__main__":
    main()
