"""Export the pixel pieces as 16x16 PNGs for Godot (run with pygame installed).

    python tools/export_sprites.py  (from the black-king-godot folder)
Reads the shared shape data from ../black-king-native/bk/sprite_data.py.
"""
import os
import sys
from pathlib import Path

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent / "black-king-native"))

import pygame  # noqa: E402
from bk.sprite_data import PALETTES, SHAPES  # noqa: E402

OUT = HERE.parent / "assets" / "pieces"
PIX = 16


def hex_rgb(c):
    c = c.lstrip("#")
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def build(kind, palette):
    surf = pygame.Surface((PIX, PIX), pygame.SRCALPHA)
    shape = SHAPES[kind]
    pal = PALETTES[palette]
    for y in range(PIX):
        row = (shape[y] if y < len(shape) else "").ljust(PIX, ".")
        for x in range(PIX):
            if row[x] in pal:
                surf.set_at((x, y), hex_rgb(pal[row[x]]) + (255,))
    return surf


def main():
    pygame.init()
    OUT.mkdir(parents=True, exist_ok=True)
    for kind in SHAPES:
        for palette in PALETTES:
            pygame.image.save(build(kind, palette), str(OUT / f"{kind}_{palette}.png"))
    print("exported", len(SHAPES) * len(PALETTES), "sprites to", OUT)


if __name__ == "__main__":
    main()
