"""Black King: Sequel — native desktop demo.

Run:  python main.py
Needs: pygame (see requirements.txt).
"""
import math
import os
import sys

import pygame

from bk import data as D
from bk import saves
from bk import sprites
from bk.engine import COLS, ROWS, Run, cheb

TILE = 48
BOARD_X, BOARD_Y = 16, 16
BOARD_W, BOARD_H = COLS * TILE, ROWS * TILE          # 576 x 672
SIDE_X = BOARD_X + BOARD_W + 20
WIN_W, WIN_H = SIDE_X + 300 + 16, BOARD_Y + BOARD_H + 16

BG = (20, 16, 26)
PANEL = (30, 24, 38)
EDGE = (57, 48, 70)
INK = (239, 231, 216)
MUTED = (167, 154, 180)
GOLD = (242, 195, 85)
RED = (255, 70, 85)

MODE_NAME = {"classic": "Classic Horde", "trail": "Forest Trail"}
MOVE_KEYS = {
    "w": (pygame.K_w, pygame.K_UP), "s": (pygame.K_s, pygame.K_DOWN),
    "a": (pygame.K_a, pygame.K_LEFT), "d": (pygame.K_d, pygame.K_RIGHT),
}


class App:
    def __init__(self):
        pygame.init()
        pygame.display.set_caption("Black King: Sequel — Demo")
        self.screen = pygame.display.set_mode((WIN_W, WIN_H))
        self.clock = pygame.time.Clock()
        self.font = pygame.font.SysFont("couriernew,consolas,monospace", 15, bold=True)
        self.small = pygame.font.SysFont("couriernew,consolas,monospace", 12)
        self.big = pygame.font.SysFont("couriernew,consolas,monospace", 30, bold=True)
        self.run = None
        self.menu_chassis = "ak47"
        self.buttons = []            # (rect, callback) for the current screen
        self.running = True

    # ----- helpers -----------------------------------------------------------
    def text(self, s, pos, font=None, color=INK, center=False):
        img = (font or self.font).render(s, True, color)
        rect = img.get_rect()
        if center:
            rect.center = pos
        else:
            rect.topleft = pos
        self.screen.blit(img, rect)
        return rect

    def button(self, rect, label, callback, sub=None, number=None, on=False):
        pygame.draw.rect(self.screen, (60, 48, 80) if on else (43, 34, 54), rect)
        pygame.draw.rect(self.screen, GOLD if on else EDGE, rect, 2)
        x = rect.x + 10
        if number is not None:
            badge = pygame.Rect(rect.x + 8, rect.y + 8, 18, 18)
            pygame.draw.rect(self.screen, GOLD, badge)
            self.text(str(number), badge.center, self.small, (21, 16, 24), center=True)
            x += 22
        self.text(label, (x, rect.y + 6))
        if sub:
            self.text(sub, (x, rect.y + 26), self.small, MUTED)
        self.buttons.append((rect, callback))

    def world_to_screen(self, x, z):
        cam = self.run.cam
        return BOARD_X + x * TILE, BOARD_Y + BOARD_H - (z - cam) * TILE

    def screen_to_world(self, px, py):
        cam = self.run.cam
        return (px - BOARD_X) / TILE, cam + (BOARD_Y + BOARD_H - py) / TILE

    # ----- board -----------------------------------------------------------
    def draw_board(self):
        r = self.run
        board = pygame.Rect(BOARD_X, BOARD_Y, BOARD_W, BOARD_H)
        pygame.draw.rect(self.screen, (16, 12, 22), board)
        c0 = int(math.floor(r.cam))
        for row in range(c0 - 1, c0 + ROWS + 1):
            _, sy = self.world_to_screen(0, row + 1)
            for x in range(COLS):
                col = (34, 26, 44) if (x + row) & 1 else (26, 20, 35)
                pygame.draw.rect(self.screen, col, (BOARD_X + x * TILE, sy, TILE, TILE))

        for ev in r.events:
            self.draw_event(ev)

        kxp, kzp = int(math.floor(r.px)), int(math.floor(r.pz))
        for e in r.enemies:
            _, top = self.world_to_screen(e.x, e.z + 1)
            left = BOARD_X + e.x * TILE
            if cheb(e.x, e.z, kxp, kzp) <= 1:
                warn = pygame.Surface((TILE, TILE), pygame.SRCALPHA)
                warn.fill((255, 70, 85, 70))
                self.screen.blit(warn, (left, top))
            sprites.draw(self.screen, e.kind, "hurt" if e.flash > 0 else "white", left + 4, top + 4, TILE - 8)
            prog = min(1.0, max(0.0, 1 - e.timer / e.interval))
            pygame.draw.rect(self.screen, (0, 0, 0), (left + 4, top + TILE - 7, TILE - 8, 4))
            pygame.draw.rect(self.screen, RED if prog > 0.8 else GOLD,
                             (left + 4, top + TILE - 7, (TILE - 8) * prog, 4))

        kx, ky = self.world_to_screen(r.px, r.pz)
        if not (r.invul > 0 and int(r.invul * 12) % 2 == 0):
            sprites.draw(self.screen, "king", "black", kx - TILE / 2 + 4, ky - TILE / 2 + 4, TILE - 8)

        for t in r.tracers:
            a = self.world_to_screen(t["x1"], t["z1"])
            b = self.world_to_screen(t["x2"], t["z2"])
            pygame.draw.line(self.screen, GOLD, a, b, 2)

        if r.swing:
            t_left, ang = r.swing
            rad = int(r.melee["reach"] * TILE)
            rect = pygame.Rect(int(kx - rad), int(ky - rad), 2 * rad, 2 * rad)
            # screen angles run clockwise, so flip the sign
            pygame.draw.arc(self.screen, (232, 232, 255), rect, -ang - 0.9, -ang + 0.9, 4)

        if r.mouse is not None and r.mouse_t > 0:
            mx, my = self.world_to_screen(*r.mouse)
            pygame.draw.circle(self.screen, GOLD, (int(mx), int(my)), 7, 1)
            pygame.draw.line(self.screen, GOLD, (mx - 11, my), (mx + 11, my), 1)
            pygame.draw.line(self.screen, GOLD, (mx, my - 11), (mx, my + 11), 1)

        if r.hit_flash > 0:
            flash = pygame.Surface((BOARD_W, BOARD_H), pygame.SRCALPHA)
            flash.fill((255, 70, 85, int(min(1, r.hit_flash * 1.5) * 90)))
            self.screen.blit(flash, (BOARD_X, BOARD_Y))

        pygame.draw.rect(self.screen, (16, 12, 18), board, 4)
        pygame.draw.rect(self.screen, EDGE, board.inflate(6, 6), 2)

    def draw_event(self, ev):
        x, top = self.world_to_screen(ev.x, ev.z + ev.h)
        w, h = ev.w * TILE, ev.h * TILE
        rect = pygame.Rect(int(x) + 4, int(top) + 4, w - 8, h - 8)
        if ev.kind == "cabin":
            pygame.draw.rect(self.screen, (58, 42, 28) if ev.used else (107, 68, 36), rect)
            roof = [(x + 2, top + h * 0.45), (x + w / 2, top + 6), (x + w - 2, top + h * 0.45)]
            pygame.draw.polygon(self.screen, (43, 26, 14), roof)
            self.text("EMPTY" if ev.used else "CABIN", (x + w / 2, top + h - 14), self.small, GOLD, center=True)
        else:
            pygame.draw.rect(self.screen, (74, 47, 92), (int(x) + 3, int(top) + 10, w - 6, h - 12))
            for i in range(4):
                col = INK if i % 2 else RED
                pygame.draw.rect(self.screen, col, (int(x) + 3 + i * (w - 6) // 4, int(top) + 3, (w - 6) // 4, 9))
            self.text("PAWN", (x + w / 2, top + h - 10), self.small, GOLD, center=True)

    # ----- side panel --------------------------------------------------------
    def draw_side(self):
        r = self.run
        s = r.stats()
        pygame.draw.rect(self.screen, PANEL, (SIDE_X, BOARD_Y, 300, BOARD_H), border_radius=0)
        pygame.draw.rect(self.screen, EDGE, (SIDE_X, BOARD_Y, 300, BOARD_H), 2)
        y = BOARD_Y + 12

        def row(label, value, color=INK):
            nonlocal y
            self.text(label, (SIDE_X + 14, y), self.small, MUTED)
            self.text(str(value), (SIDE_X + 150, y), self.font, color)
            y += 24

        self.text("BLACK KING · SEQUEL", (SIDE_X + 14, y), self.font, GOLD)
        y += 28
        row("HP", f"{r.hp} / {r.max_hp}", RED)
        if r.reload_t > 0:
            pct = int((1 - r.reload_t / r.reload_max) * 100)
            row("AMMO", f"RELOAD {pct}%", GOLD)
        else:
            row("AMMO", f"{r.mag} / {r.reserve}")
        row("SCRAP", r.scrap, GOLD)
        row("STAGE", r.stage)
        row("SCORE", r.score(), GOLD)
        row("DISTANCE", int(r.cam))
        row("COMBO", f"x{r.combo}")
        row("MODE", MODE_NAME[r.mode])
        y += 8
        pygame.draw.line(self.screen, EDGE, (SIDE_X + 14, y), (SIDE_X + 286, y))
        y += 10
        self.text("GUN", (SIDE_X + 14, y), self.font, GOLD)
        y += 24
        self.text(s["name"], (SIDE_X + 14, y), self.font)
        y += 22
        parts = list(r.slots.values())
        if not parts:
            self.text("no parts fitted", (SIDE_X + 14, y), self.small, MUTED)
            y += 18
        for p in parts:
            pen = next((v for n, v in s["penal"] if n == p["name"]), 0)
            tag = f"  (-{round(pen * 100)}%)" if pen else ""
            self.text(f"{p['slot']}: {p['name']}{tag}", (SIDE_X + 14, y), self.small,
                      RED if pen else INK)
            y += 17
        y += 6
        self.text(f"melee: {r.melee['name']}", (SIDE_X + 14, y), self.small, INK)
        y += 26
        self.text(r.msg if r.msg_t > 0 else "", (SIDE_X + 14, y), self.small, GOLD)
        y = BOARD_Y + BOARD_H - 150
        pygame.draw.line(self.screen, EDGE, (SIDE_X + 14, y - 8), (SIDE_X + 286, y - 8))
        keys = [
            "WASD/Arrows move · Mouse aim",
            "Click/Space fire · R reload",
            "F/Right-click melee · E interact",
            "Esc/P pause · H help",
            "1–4 choose in cabin/shop",
        ]
        for line in keys:
            self.text(line, (SIDE_X + 14, y), self.small, MUTED)
            y += 20

    # ----- overlays -----------------------------------------------------------
    def draw_overlay(self, title, body, choices):
        self.buttons = []
        shade = pygame.Surface((BOARD_W, BOARD_H), pygame.SRCALPHA)
        shade.fill((12, 8, 18, 225))
        self.screen.blit(shade, (BOARD_X, BOARD_Y))
        cx = BOARD_X + BOARD_W // 2
        self.text(title, (cx, BOARD_Y + 60), self.big, INK, center=True)
        y = BOARD_Y + 110
        for line in body.split("\n"):
            self.text(line, (BOARD_X + 40, y), self.small, INK)
            y += 20
        y += 16
        for i, c in enumerate(choices):
            rect = pygame.Rect(BOARD_X + 60, y, BOARD_W - 120, 52)
            self.button(rect, c.label, lambda idx=i: self.choose(idx), sub=c.detail or None, number=i + 1)
            y += 62

    def draw_menu(self):
        self.buttons = []
        self.screen.fill(BG)
        self.text("BLACK KING", (WIN_W // 2, 60), self.big, INK, center=True)
        self.text("SEQUEL · DEMO", (WIN_W // 2, 96), self.font, GOLD, center=True)
        self.text("Choose your gun", (WIN_W // 2 - 220, 140), self.font, GOLD)
        for i, c in enumerate(D.CHASSIS):
            col, row = i % 2, i // 2
            rect = pygame.Rect(WIN_W // 2 - 300 + col * 310, 170 + row * 66, 300, 56)
            self.button(rect, c["name"], lambda cid=c["id"]: self.pick_chassis(cid),
                        sub=f"{c['genre']} · {c['dmg']} dmg · {c['rate']}/s", on=(c["id"] == self.menu_chassis))
        self.text("Choose a mode", (WIN_W // 2 - 220, 530), self.font, GOLD)
        self.button(pygame.Rect(WIN_W // 2 - 300, 560, 300, 60), "CLASSIC HORDE",
                    lambda: self.start("classic"), sub=f"Endless push · best {saves.load_best('classic')}")
        self.button(pygame.Rect(WIN_W // 2 + 10, 560, 300, 60), "FOREST TRAIL",
                    lambda: self.start("trail"), sub=f"Cabins & Pawnbroker · best {saves.load_best('trail')}")
        self.text("Melee (Rusty Pipe) is always in your pocket. Parts from cabins and the Pawnbroker change your gun.",
                  (WIN_W // 2, 650), self.small, MUTED, center=True)

    # ----- actions -----------------------------------------------------------
    def pick_chassis(self, cid):
        self.menu_chassis = cid

    def start(self, mode):
        self.run = Run(mode, self.menu_chassis)
        self.buttons = []

    def choose(self, index):
        if not self.run:
            return
        result = self.run.choose(index)
        self.handle_result(result)

    def handle_result(self, result):
        if result == "menu":
            self.run = None
        elif result == "restart" and self.run:
            self.start(self.run.mode)

    def check_game_over(self):
        r = self.run
        if r and r.state == "over" and not r.score_saved:
            saves.save_best(r.mode, r.score())
            r.score_saved = True

    # ----- input -----------------------------------------------------------
    def on_key(self, event):
        k = event.key
        r = self.run
        if r is None:
            return
        if k in (pygame.K_SPACE, pygame.K_RETURN, pygame.K_KP_ENTER):
            if r.state == "play":
                r.firing = True
                r.fire()
            elif r.state == "over" and k == pygame.K_RETURN:
                self.handle_result("restart")
            return
        if r.state in ("pick", "shop", "over"):
            if pygame.K_1 <= k <= pygame.K_4:
                self.choose(k - pygame.K_1)
            elif k in (pygame.K_ESCAPE, pygame.K_e) and r.state == "shop":
                r.close_panel()
            elif k == pygame.K_r and r.state == "over":
                self.handle_result("restart")
            return
        if r.state in ("pause", "help"):
            if k in (pygame.K_ESCAPE, pygame.K_p):
                r.close_panel()
            elif k == pygame.K_h:
                r.close_panel() if r.state == "help" else r.open_help()
            return
        if k == pygame.K_r:
            r.reload()
        elif k == pygame.K_f:
            r.do_melee()
        elif k == pygame.K_e:
            r.interact()
        elif k in (pygame.K_ESCAPE, pygame.K_p):
            r.pause()
        elif k == pygame.K_h:
            r.open_help()

    def on_mouse_down(self, event):
        if event.button == 1:
            for rect, cb in self.buttons:
                if rect.collidepoint(event.pos):
                    cb()
                    return
        r = self.run
        if r is None or r.state != "play":
            return
        if event.button == 3:
            r.do_melee()
        elif event.button == 1:
            r.firing = True
            r.fire()

    def on_mouse_up(self, event):
        if event.button == 1 and self.run:
            self.run.firing = False

    def on_mouse_move(self, event):
        if self.run is None:
            return
        self.run.mouse = self.screen_to_world(*event.pos)
        self.run.mouse_t = 3.0

    def read_move(self):
        pressed = pygame.key.get_pressed()
        mx = (1 if any(pressed[k] for k in MOVE_KEYS["d"]) else 0) - (1 if any(pressed[k] for k in MOVE_KEYS["a"]) else 0)
        mz = (1 if any(pressed[k] for k in MOVE_KEYS["w"]) else 0) - (1 if any(pressed[k] for k in MOVE_KEYS["s"]) else 0)
        return mx, mz

    # ----- main loop -----------------------------------------------------------
    def frame(self, dt):
        r = self.run
        if r is not None:
            r.move = self.read_move()
            r.update(dt)
            self.check_game_over()
            if r.state == "play" and r.firing:
                r.fire()

    def draw(self):
        self.buttons = []
        if self.run is None:
            self.draw_menu()
        else:
            self.screen.fill(BG)
            self.draw_board()
            self.draw_side()
            r = self.run
            if r.state in ("pick", "shop", "pause", "help", "over"):
                self.draw_overlay(r.panel_title, r.panel_body, r.choices)
        pygame.display.flip()

    def run_loop(self):
        while self.running:
            dt = min(0.05, self.clock.tick(60) / 1000)
            for event in pygame.event.get():
                if event.type == pygame.QUIT:
                    self.running = False
                elif event.type == pygame.KEYDOWN:
                    self.on_key(event)
                elif event.type == pygame.KEYUP:
                    if event.key in (pygame.K_SPACE, pygame.K_RETURN, pygame.K_KP_ENTER) and self.run:
                        self.run.firing = False
                elif event.type == pygame.MOUSEBUTTONDOWN:
                    self.on_mouse_down(event)
                elif event.type == pygame.MOUSEBUTTONUP:
                    self.on_mouse_up(event)
                elif event.type == pygame.MOUSEMOTION:
                    self.on_mouse_move(event)
            self.frame(dt)
            self.draw()
        pygame.quit()


def main():
    if "--smoke" in sys.argv:
        # Headless start-up check for CI: a few frames on the menu and in a run.
        os.environ.setdefault("SDL_VIDEODRIVER", "dummy")
        app = App()
        app.draw()
        app.start("classic")
        for _ in range(120):
            app.frame(1 / 60)
            app.draw()
        print("smoke ok", int(app.run.cam * 10), app.run.state)
        pygame.quit()
        return
    App().run_loop()


if __name__ == "__main__":
    main()
