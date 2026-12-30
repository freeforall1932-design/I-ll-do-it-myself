"""Engine tests. Run from the project folder:  python -m unittest discover -s tests -v"""
import os
import random
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from bk import data as D  # noqa: E402
from bk import saves  # noqa: E402
from bk.engine import Event, Run  # noqa: E402


def part(pid):
    return D.PARTS_BY_ID[pid]


class PenaltyRules(unittest.TestCase):
    def test_ak_starts_clean(self):
        r = Run("classic", "ak47")
        self.assertEqual(r.stats()["penal"], [])
        self.assertEqual(r.stats()["mag"], 30)

    def test_same_genre_is_free(self):
        r = Run("classic", "ak47")
        r.fit(part("extmag"))
        self.assertEqual(r.stats()["mag"], 42)
        r.fit(part("scope"))
        self.assertEqual(r.stats()["penal"], [])

    def test_same_family_small_penalty(self):
        r = Run("classic", "vz61")     # SMG is in the 'auto' family
        r.fit(part("longbarrel"))      # lists Assault Rifle (same family), not SMG
        s = r.stats()
        self.assertEqual(len(s["penal"]), 1)
        self.assertAlmostEqual(s["penal"][0][1], 0.10)
        self.assertAlmostEqual(s["range"], 4 + 2 * 0.9)

    def test_cross_family_is_30_percent_and_scales_mods(self):
        r = Run("classic", "ak47")
        r.fit(part("choke"))           # shotgun-only part on an AK: different family
        s = r.stats()
        self.assertEqual(len(s["penal"]), 1)
        self.assertAlmostEqual(s["penal"][0][1], 0.30)
        self.assertAlmostEqual(s["spread"], 0.05 - 0.06 * 0.7)

    def test_wildcard_parts_have_no_penalty(self):
        r = Run("classic", "bolt")
        r.fit(part("piercing"))
        self.assertEqual(r.stats()["penal"], [])


class RealTime(unittest.TestCase):
    def setUp(self):
        random.seed(7)

    def test_walking_forward_pushes_camera_and_spawns(self):
        r = Run("classic", "ak47")
        for i in range(60 * 10):
            r.move = (0, 1)
            r.update(1 / 60)
            if r.state != "play":
                break
        self.assertGreater(r.cam, 4)
        self.assertGreaterEqual(r.pz, r.cam + 3 - 1e-9)
        self.assertLessEqual(r.pz, r.cam + 13 + 1e-9)
        self.assertGreater(len(r.enemies) + r.kills, 0)

    def test_king_cannot_fall_behind_rear_limit(self):
        r = Run("classic", "ak47")
        for _ in range(60 * 5):
            r.move = (0, -1)               # try to back off as far as possible
            r.update(1 / 60)
        self.assertGreaterEqual(r.pz, r.cam + 3 - 1e-9)

    def test_fire_spends_a_round_and_hits_in_front(self):
        r = Run("classic", "ak47")
        r.enemies.clear()
        from bk.engine import Enemy
        e = Enemy("pawn", int(r.px), int(r.pz) + 3, 1)
        r.enemies.append(e)
        r.facing = 3.14159 / 2
        before = r.mag
        r.fire()
        self.assertEqual(r.mag, before - 1)
        self.assertLess(e.hp, 2 + 1)   # damaged or dead

    def test_melee_hits_adjacent_enemy(self):
        r = Run("classic", "ak47")
        r.enemies.clear()
        from bk.engine import Enemy
        e = Enemy("pawn", int(r.px), int(r.pz) + 1, 1)
        r.enemies.append(e)
        r.facing = 3.14159 / 2
        r.do_melee()
        self.assertTrue(e.dead or e.hp < 2)
        self.assertGreater(r.melee_cd, 0)

    def test_reload_refills_magazine(self):
        r = Run("classic", "dbl")
        r.mag = 0
        r.reload()
        self.assertGreater(r.reload_t, 0)
        for _ in range(200):
            r.update(1 / 60)
        self.assertEqual(r.mag, 2)

    def test_adjacent_enemy_ends_run(self):
        r = Run("classic", "ak47")
        r.hp = 1
        r.enemies.clear()
        from bk.engine import Enemy
        e = Enemy("queen", int(r.px), int(r.pz) + 1, 1)
        r.enemies.append(e)
        r.update(1 / 60)
        self.assertEqual(r.state, "over")


class Events(unittest.TestCase):
    def setUp(self):
        random.seed(3)

    def test_cabin_pick_and_scrap_reward(self):
        r = Run("trail", "pump")
        cab = Event("cabin", 3, r.cam + 5, 2, 2)
        r.events.append(cab)
        r.px, r.pz = 4.0, cab.z + 1
        r.update(1 / 60)
        self.assertEqual(r.state, "pick")
        self.assertTrue(cab.used)
        before = r.scrap
        r.choose(1)                     # Scrap cache
        self.assertEqual(r.state, "play")
        self.assertEqual(r.scrap, before + 25)

    def test_cabin_cannot_be_skipped(self):
        r = Run("trail", "pump")
        cab = Event("cabin", 3, r.cam + 5, 2, 2)
        r.events.append(cab)
        r.px, r.pz = 4.0, cab.z + 1
        r.update(1 / 60)
        r.close_panel()
        self.assertEqual(r.state, "pick")

    def test_pawnbroker_sells_ammo_for_scrap(self):
        r = Run("trail", "pump")
        shop = Event("shop", 8, r.cam + 6, 2, 1)
        r.events.append(shop)
        r.px, r.pz = 9.0, shop.z + 0.5
        r.update(1 / 60)
        self.assertIs(r.near_shop, shop)
        r.scrap = 50
        r.interact()
        self.assertEqual(r.state, "shop")
        idx = [c.action for c in r.choices].index("buy_ammo")
        before = r.reserve
        r.choose(idx)
        self.assertEqual(r.reserve, before + 30)
        self.assertEqual(r.scrap, 38)

    def test_pawnbroker_refuses_without_scrap(self):
        r = Run("trail", "pump")
        r.scrap = 0
        r.open_shop(Event("shop", 0, 0, 2, 1))
        idx = [c.action for c in r.choices].index("buy_ammo")
        before = r.reserve
        r.choose(idx)
        self.assertEqual(r.reserve, before)
        self.assertEqual(r.state, "shop")


class Saves(unittest.TestCase):
    def test_modes_have_separate_best_scores(self):
        with tempfile.TemporaryDirectory() as d:
            os.environ["BK_SAVE_DIR"] = d
            try:
                saves.save_best("classic", 1200)
                saves.save_best("trail", 300)
                saves.save_best("classic", 500)   # lower: ignored
                self.assertEqual(saves.load_best("classic"), 1200)
                self.assertEqual(saves.load_best("trail"), 300)
                self.assertTrue((Path(d) / "classic.json").exists())
                self.assertTrue((Path(d) / "trail.json").exists())
            finally:
                del os.environ["BK_SAVE_DIR"]

    def test_bad_save_file_reads_as_zero(self):
        with tempfile.TemporaryDirectory() as d:
            os.environ["BK_SAVE_DIR"] = d
            try:
                (Path(d) / "classic.json").write_text("not json")
                self.assertEqual(saves.load_best("classic"), 0)
            finally:
                del os.environ["BK_SAVE_DIR"]


if __name__ == "__main__":
    unittest.main()
