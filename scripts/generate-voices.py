#!/usr/bin/env python3
"""
Generates warm, friendly German neural voiceover clips (MP3) for
"Die bunte Such-Insel" using Microsoft Edge Neural TTS (de-DE-TanjaNeural)
and writes `public/voice/manifest.json`.

Run:
    python3 scripts/generate-voices.py
"""
import asyncio
import json
from pathlib import Path
import edge_tts

VOICE = "de-DE-TanjaNeural"
RATE = "-4%"  # Warm, unhurried storytelling pace ideal for a 4-year-old
OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "voice"

CLIPS: dict[str, str] = {
    # Cheerful praise intros (played before the discovered item clip)
    "praise_0": "Super gefunden!",
    "praise_1": "Klasse gemacht!",
    "praise_2": "Toll entdeckt!",
    "praise_3": "Juhu! Da ist es!",
    "praise_4": "Bravo!",

    # Hint / card tap intros
    "seek_0": "Such mal!",
    "seek_1": "Wo versteckt sich?",
    "here_0": "Schau mal hier!",

    # Reshuffle
    "reshuffle": "Alle Schätze sind neu versteckt! Viel Spaß beim Suchen!",

    # 6 World welcomes
    "world_island": "Willkommen auf der sonnigen Spiel-Insel!",
    "world_pirate": "Willkommen in der Piraten-Bucht!",
    "world_forest": "Willkommen im Zauberwald!",
    "world_space": "Willkommen auf der Weltraum-Station!",
    "world_alps": "Willkommen in den Schnee-Alpen!",
    "world_castle": "Willkommen in der Mittelalter-Burg!",

    # 6 World celebrations
    "win_island": "Hurra! Du hast alle Schätze auf der sonnigen Spiel-Insel gefunden!",
    "win_pirate": "Hurra! Du hast alle Schätze in der Piraten-Bucht gefunden!",
    "win_forest": "Hurra! Du hast alle Schätze im Zauberwald gefunden!",
    "win_space": "Hurra! Du hast alle Schätze auf der Weltraum-Station gefunden!",
    "win_alps": "Hurra! Du hast alle Schätze in den Schnee-Alpen gefunden!",
    "win_castle": "Hurra! Du hast alle Schätze in der Mittelalter-Burg gefunden!",

    # Level 1: Sonnige Spiel-Insel (10)
    "item_car": "Das rote Auto!",
    "item_duck": "Die gelbe Ente!",
    "item_ball": "Der blaue Ball!",
    "item_dino": "Der grüne Dino!",
    "item_rocket": "Die Rakete!",
    "item_teddy": "Der Teddybär!",
    "item_star": "Der Goldstern!",
    "item_truck": "Der orange LKW!",
    "item_icecream": "Das rosa Eis!",
    "item_flower": "Die lila Blume!",

    # Level 2: Piraten-Bucht (11)
    "item_parrot": "Der Papagei!",
    "item_chest": "Die Schatztruhe!",
    "item_anchor": "Der Anker!",
    "item_crab": "Die rote Krabbe!",
    "item_shipbottle": "Die Flaschenpost!",
    "item_compass": "Der Kompass!",
    "item_spyglass": "Das Fernrohr!",
    "item_piratehat": "Der Piratenhut!",
    "item_shell": "Die Muschel!",
    "item_starfish": "Der Seestern!",
    "item_goldcoin": "Die Goldmünze!",

    # Level 3: Zauberwald (11)
    "item_owl": "Die Eule!",
    "item_fox": "Der Fuchs!",
    "item_frog": "Der Frosch!",
    "item_unicorn": "Das Einhorn!",
    "item_wand": "Der Zauberstab!",
    "item_potion": "Der Zaubertrank!",
    "item_lantern": "Die Laterne!",
    "item_butterfly": "Der Schmetterling!",
    "item_acorn": "Die Gold-Eichel!",
    "item_snail": "Die Schnecke!",
    "item_spellbook": "Das Zauberbuch!",

    # Level 4: Weltraum-Station (10)
    "item_astronaut": "Der Astronaut!",
    "item_alien": "Der kleine Alien!",
    "item_ufo": "Das Mini-UFO!",
    "item_robot": "Der Roboter!",
    "item_saturn": "Der Mini-Saturn!",
    "item_meteor": "Der Meteorit!",
    "item_rover": "Der Mond-Rover!",
    "item_crystal": "Der Kristall!",
    "item_laser": "Der Laser!",
    "item_flag": "Die Mond-Flagge!",

    # Level 5: Schnee-Alpen (11)
    "item_penguin": "Der Pinguin!",
    "item_snowman": "Der Schneemann!",
    "item_sled": "Der Schlitten!",
    "item_polarbear": "Der Eisbär!",
    "item_mitten": "Der Handschuh!",
    "item_mug": "Der Kakao!",
    "item_skis": "Die blauen Ski!",
    "item_reindeer": "Das Rentier!",
    "item_snowflake": "Der Eiskristall!",
    "item_gift": "Das Geschenk!",
    "item_bell": "Die Glocke!",

    # Level 6: Mittelalter-Burg (11)
    "item_crown": "Die Goldkrone!",
    "item_dragon": "Der Baby-Drache!",
    "item_knight": "Der Ritter-Schild!",
    "item_sword": "Das Schwert!",
    "item_horse": "Das Ritterpferd!",
    "item_goblet": "Der Goldkelch!",
    "item_key": "Der Burgschlüssel!",
    "item_scroll": "Die Schatzrolle!",
    "item_torch": "Die Fackel!",
    "item_lute": "Die Laute!",
    "item_catapult": "Das Katapult!",

    # Bonus secret egg
    "bonus_found": "Wow! Du hast das geheime goldene Überraschungs-Ei gefunden!",

    # 3 New World welcomes & wins
    "world_dino": "Willkommen im Dino-Dschungel!",
    "world_reef": "Willkommen im Korallenriff!",
    "world_farm": "Willkommen auf dem bunten Bauernhof!",
    "win_dino": "Hurra! Du hast alle Schätze im Dino-Dschungel gefunden!",
    "win_reef": "Hurra! Du hast alle Schätze im Korallenriff gefunden!",
    "win_farm": "Hurra! Du hast alle Schätze auf dem bunten Bauernhof gefunden!",

    # Level 7: Dino-Dschungel (10)
    "item_trex": "Der Baby T-Rex!",
    "item_triceratops": "Der Triceratops!",
    "item_dinoegg": "Das Dino-Ei!",
    "item_amber": "Der Bernstein!",
    "item_footprint": "Das Fossil!",
    "item_volcanogem": "Der Vulkan-Rubin!",
    "item_fernleaf": "Der Gold-Farn!",
    "item_drum": "Die Dschungel-Trommel!",
    "item_binoculars": "Das Fernglas!",
    "item_compassrose": "Der Forscher-Hut!",

    # Level 8: Korallenriff (10)
    "item_clownfish": "Der Clownfisch!",
    "item_seahorse": "Das Seepferdchen!",
    "item_octopus": "Der Oktopus!",
    "item_turtle": "Die Schildkröte!",
    "item_pearl": "Die Perlen-Muschel!",
    "item_submarine": "Das Mini-U-Boot!",
    "item_divinghelmet": "Der Taucherhelm!",
    "item_seacrown": "Die Meeres-Krone!",
    "item_jellyfish": "Die Leucht-Qualle!",
    "item_coralstar": "Der Korallen-Stern!",

    # Level 9: Bunter Bauernhof (10)
    "item_tractor": "Der grüne Traktor!",
    "item_cow": "Die Kuh!",
    "item_pig": "Das rosa Schweinchen!",
    "item_sheep": "Das Schaf!",
    "item_chicken": "Das Huhn!",
    "item_pumpkin": "Der Kürbis!",
    "item_sunflower": "Die Sonnenblume!",
    "item_milkcan": "Die Milchkanne!",
    "item_strawhat": "Der Strohhut!",
    "item_wheelbarrow": "Die Schubkarre!",
}


async def generate_one(sem: asyncio.Semaphore, key: str, text: str) -> tuple[str, str]:
    out_file = OUT_DIR / f"{key}.mp3"
    if out_file.exists() and out_file.stat().st_size > 1000:
        return key, f"./voice/{key}.mp3"
    async with sem:
        for attempt in range(3):
            try:
                communicate = edge_tts.Communicate(text, VOICE, rate=RATE)
                await communicate.save(str(out_file))
                if out_file.stat().st_size > 1000:
                    return key, f"./voice/{key}.mp3"
            except Exception:
                if attempt == 2:
                    raise
                await asyncio.sleep(0.8 * (attempt + 1))
    raise RuntimeError(f"Failed to generate {key}")


async def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(6)
    tasks = [generate_one(sem, k, v) for k, v in CLIPS.items()]
    results = await asyncio.gather(*tasks)

    manifest = {k: path for k, path in sorted(results)}
    manifest_path = OUT_DIR / "manifest.json"
    manifest_path.write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    total_bytes = sum((OUT_DIR / f"{k}.mp3").stat().st_size for k in manifest)
    print(f"Generated {len(manifest)} German neural voice clips ({total_bytes / 1024:.1f} KB total) in {OUT_DIR}")


if __name__ == "__main__":
    asyncio.run(main())
