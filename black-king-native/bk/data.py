"""Black King: Sequel — tuning tables (native desktop build).

Original names and numbers. Placeholder balance, meant for tuning.
"""

# Genre families decide the size of a mismatch penalty.
GENRE_FAMILY = {
    "Assault Rifle": "auto",
    "SMG": "auto",
    "Machine Gun": "auto",
    "Shotgun": "scatter",
    "Sniper": "precision",
    "Pistol": "sidearm",
}

# Chassis = the gun body. lanes = rays per shot; spread in radians.
CHASSIS = [
    dict(id="ak47", name="AK-47", genre="Assault Rifle", lanes=1, pierce=1, dmg=4, rate=4.0, range=6, mag=30, reload=2.2, spread=0.05, crit=0.0),
    dict(id="m4", name="M4 Carbine", genre="Assault Rifle", lanes=1, pierce=0, dmg=3, rate=5.0, range=6, mag=30, reload=2.0, spread=0.03, crit=0.0),
    dict(id="vz61", name="Vz. 61 Skorpion", genre="SMG", lanes=1, pierce=0, dmg=2, rate=8.0, range=4, mag=25, reload=1.6, spread=0.08, crit=0.0),
    dict(id="dbl", name="Double-barrel", genre="Shotgun", lanes=3, pierce=0, dmg=3, rate=1.2, range=4, mag=2, reload=1.0, spread=0.16, crit=0.0),
    dict(id="pump", name="Pump Shotgun", genre="Shotgun", lanes=5, pierce=0, dmg=2, rate=1.0, range=3, mag=6, reload=0.5, spread=0.22, crit=0.0),
    dict(id="bolt", name="Bolt Sniper", genre="Sniper", lanes=1, pierce=2, dmg=7, rate=0.9, range=9, mag=5, reload=2.6, spread=0.01, crit=0.1),
    dict(id="hand", name="Hand Cannon", genre="Pistol", lanes=3, pierce=0, dmg=4, rate=1.5, range=3, mag=8, reload=1.2, spread=0.10, crit=0.0),
]
CHASSIS_BY_ID = {c["id"]: c for c in CHASSIS}

# Parts: one slot each; genres lists compatible genres ("*" = any).
# Mods are scaled by (1 - penalty) when fitted to a mismatched gun.
PARTS = [
    dict(id="longbarrel", slot="barrel", name="Long Barrel", genres=["Assault Rifle", "Sniper", "Pistol"], mods=dict(range=2, dmg=0.5), tier=1),
    dict(id="choke", slot="barrel", name="Choke", genres=["Shotgun"], mods=dict(spread=-0.06, range=1), tier=1),
    dict(id="comp", slot="barrel", name="Compensator", genres=["Assault Rifle", "SMG", "Machine Gun"], mods=dict(spread=-0.02, rate=0.5), tier=2),
    dict(id="sawed", slot="barrel", name="Sawed-off Barrel", genres=["Shotgun", "Pistol"], mods=dict(dmg=1, range=-1), tier=2),
    dict(id="folding", slot="stock", name="Folding Stock", genres=["Assault Rifle", "SMG", "Machine Gun"], mods=dict(spread=-0.015, reload=-0.3), tier=1),
    dict(id="cheek", slot="stock", name="Cheek Rest", genres=["Sniper"], mods=dict(spread=-0.01, dmg=1), tier=1),
    dict(id="extmag", slot="mag", name="Extended Magazine", genres=["Assault Rifle", "SMG", "Machine Gun", "Pistol"], mods=dict(mag=12), tier=1),
    dict(id="drum", slot="mag", name="Drum Magazine", genres=["SMG", "Assault Rifle"], mods=dict(mag=18, reload=0.6), tier=2),
    dict(id="shelltube", slot="mag", name="Shell Tube", genres=["Shotgun"], mods=dict(mag=3), tier=1),
    dict(id="redot", slot="sight", name="Red Dot", genres=["Assault Rifle", "SMG", "Pistol", "Machine Gun"], mods=dict(crit=0.1), tier=1),
    dict(id="scope", slot="sight", name="4x Scope", genres=["Sniper", "Assault Rifle"], mods=dict(range=2, crit=0.15), tier=2),
    dict(id="vgrip", slot="grip", name="Vertical Grip", genres=["Assault Rifle", "SMG"], mods=dict(rate=0.8), tier=1),
    dict(id="trigger", slot="grip", name="Trigger Job", genres=["Pistol", "Sniper", "Shotgun"], mods=dict(rate=0.3), tier=1),
    dict(id="piercing", slot="special", name="Piercing Rounds", genres=["*"], mods=dict(pierce=1, dmg=-0.5), tier=2),
    dict(id="hollow", slot="special", name="Hollow Point", genres=["*"], mods=dict(dmg=2, pierce=-1), tier=3),
]
PARTS_BY_ID = {p["id"]: p for p in PARTS}

# Melee: no parts. Swing with F or right mouse button.
MELEE = [
    dict(id="pipe", name="Rusty Pipe", dmg=3, reach=1.4, cd=0.6),
    dict(id="axe", name="Fire Axe", dmg=6, reach=1.2, cd=1.1),
    dict(id="bayo", name="Bayonet", dmg=2, reach=1.7, cd=0.35),
]

ALL8 = [(1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)]

# Enemy pieces. moves are (dx, dz); enemies walk toward lower z (down the screen).
ENEMY = {
    "pawn": dict(hp=2, dmg=1, interval=1.1, value=2, slide=1, min_stage=1,
                 moves=[(0, -1), (-1, -1), (1, -1)]),
    "knight": dict(hp=3, dmg=1, interval=1.4, value=4, slide=1, min_stage=2,
                   moves=[(1, 2), (2, 1), (-1, 2), (-2, 1), (1, -2), (2, -1), (-1, -2), (-2, -1)]),
    "bishop": dict(hp=3, dmg=1, interval=1.2, value=4, slide=3, min_stage=3,
                   moves=[(1, 1), (-1, 1), (1, -1), (-1, -1)]),
    "rook": dict(hp=5, dmg=2, interval=1.5, value=6, slide=3, min_stage=4,
                 moves=[(1, 0), (-1, 0), (0, 1), (0, -1)]),
    "queen": dict(hp=6, dmg=2, interval=1.0, value=9, slide=3, min_stage=6, moves=ALL8),
    "king": dict(hp=10, dmg=3, interval=1.3, value=15, slide=1, min_stage=8, moves=ALL8),
}
