"""Pixel-art chess pieces, built as pygame surfaces from the shared shape data."""
import pygame

from .sprite_data import PALETTES, SHAPES

PIX = 16
_cache = {}


def _hex(c):
    c = c.lstrip("#")
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def build(kind, palette):
    key = (kind, palette)
    if key in _cache:
        return _cache[key]
    shape = SHAPES.get(kind, SHAPES["pawn"])
    pal = PALETTES.get(palette, PALETTES["white"])
    surf = pygame.Surface((PIX, PIX), pygame.SRCALPHA)
    for y in range(PIX):
        row = (shape[y] if y < len(shape) else "").ljust(PIX, ".")
        for x in range(PIX):
            ch = row[x]
            if ch in pal:
                surf.set_at((x, y), _hex(pal[ch]) + (255,))

    def dot(x, y, col, w=1, h=1):
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                surf.set_at((xx, yy), _hex(col) + (255,))

    # Same small accents as the browser build
    if kind == "king" and palette == "black":
        dot(6, 8, "#ff4655"); dot(9, 8, "#ff4655")
        dot(7, 2, "#ffcf4a", 2, 1)
    elif kind == "king" and palette == "white":
        dot(7, 2, "#e2b84a", 2, 3)
    elif kind == "bishop" and palette == "white":
        dot(8, 5, "#3b3542", 1, 2)
    elif kind == "knight" and palette == "white":
        dot(11, 3, "#3b3542")
    _cache[key] = surf
    return surf


def draw(surface, kind, palette, x, y, size):
    img = build(kind, palette)
    surface.blit(pygame.transform.scale(img, (int(size), int(size))), (int(x), int(y)))
