/* Pixel-art chess piece sprites for Black King: Last Checkmate */
(function (global) {
  'use strict';

  const PIX = 16;

  const SHAPES = {
    pawn: [
      '................',
      '......oooo......',
      '.....ohbbho.....',
      '.....obbbbo.....',
      '.....osbbso.....',
      '......oooo......',
      '.....obbbbo.....',
      '....obbbbbbo....',
      '...obhbbbbhbo...',
      '..obbbbbbbbbbo..',
      '..osbbbbbbbbs...',
      '..osssssssssso..',
      '....oooooooo....',
      '................',
      '................',
      '................'
    ],
    rook: [
      '................',
      '...oo..oo..oo...',
      '...ob..ob..ob...',
      '...ob..ob..ob...',
      '...obbbbbbbbo...',
      '...ohbbbbbbho...',
      '....obbbbbbo....',
      '....obbbbbbo....',
      '....obbbbbbo....',
      '...obbbbbbbbo...',
      '..obhbbbbbbhbo..',
      '..osbbbbbbbbs...',
      '..osssssssssso..',
      '....oooooooo....',
      '................',
      '................'
    ],
    knight: [
      '................',
      '.........oooo...',
      '........ohbbo...',
      '.......ohbbbo...',
      '......ohbbbo....',
      '.....ohbbbo.....',
      '....obbbbo......',
      '...obhbbbo......',
      '..obbbbbbo......',
      '..obbbbbbo......',
      '..osbbbbbo......',
      '...osbbbo.......',
      '....ooooo.......',
      '..ooooooooo.....',
      '................',
      '................'
    ],
    bishop: [
      '................',
      '.......oo.......',
      '......ohbo......',
      '.....ohbbho.....',
      '.....obbbbo.....',
      '.....obbbbo.....',
      '.....obbbbo.....',
      '....obbbbbbo....',
      '...obhbbbbhbo...',
      '..obbbbbbbbbbo..',
      '..osbbbbbbbbs...',
      '..osssssssssso..',
      '....oooooooo....',
      '................',
      '................',
      '................'
    ],
    queen: [
      '................',
      '...oo.oo.oo.oo..',
      '...ob.ob.ob.ob..',
      '...obbbbbbbbbbo.',
      '....ohbbbbbbho..',
      '....obbbbbbbbo..',
      '.....obbbbbbo...',
      '....obbbbbbbbo..',
      '...obhbbbbbbhbo.',
      '..obbbbbbbbbbbbo',
      '..osbbbbbbbbbbs.',
      '..osssssssssssso',
      '....ooooooooooo.',
      '................',
      '................',
      '................'
    ],
    king: [
      '................',
      '.......oo.......',
      '.......ob.......',
      '......ooboo.....',
      '......obbbbo....',
      '.....ohbbbbho...',
      '.....obbbbbbo...',
      '....obbbbbbbbo..',
      '...obhbbbbbbhbo.',
      '..obbbbbbbbbbbbo',
      '..osbbbbbbbbbbs.',
      '..osssssssssssso',
      '....ooooooooooo.',
      '................',
      '................',
      '................'
    ]
  };

  const PALETTES = {
    white: { o: '#24212b', b: '#f2ecdc', h: '#ffffff', s: '#b8ae97', a: '#d6a13a' },
    black: { o: '#0b0910', b: '#3a2d44', h: '#685474', s: '#231a2b', a: '#ff4655' },
    hurt:  { o: '#2a0b10', b: '#ff8a7a', h: '#fff0e6', s: '#c33b3b', a: '#ffd34a' }
  };

  const cache = {};

  function build(type, paletteName) {
    const key = type + '_' + paletteName;
    if (cache[key]) return cache[key];
    const shape = SHAPES[type] || SHAPES.pawn;
    const pal = PALETTES[paletteName] || PALETTES.white;
    const c = document.createElement('canvas');
    c.width = PIX;
    c.height = PIX;
    const g = c.getContext('2d');
    for (let y = 0; y < PIX; y++) {
      const row = (shape[y] || '').padEnd(PIX, '.');
      for (let x = 0; x < PIX; x++) {
        const ch = row[x];
        if (pal[ch]) {
          g.fillStyle = pal[ch];
          g.fillRect(x, y, 1, 1);
        }
      }
    }
    // Crimson eyes for the player king, gold slit for the white queen/king
    if (type === 'king' && paletteName === 'black') {
      g.fillStyle = '#ff4655';
      g.fillRect(6, 8, 1, 1);
      g.fillRect(9, 8, 1, 1);
      g.fillStyle = '#ffcf4a';
      g.fillRect(7, 2, 2, 1);
    } else if (type === 'king' && paletteName === 'white') {
      g.fillStyle = '#e2b84a';
      g.fillRect(7, 2, 2, 3);
    } else if (type === 'bishop' && paletteName === 'white') {
      g.fillStyle = '#3b3542';
      g.fillRect(8, 5, 1, 2);
    } else if (type === 'knight' && paletteName === 'white') {
      g.fillStyle = '#3b3542';
      g.fillRect(11, 3, 1, 1);
    }
    cache[key] = c;
    return c;
  }

  function draw(ctx, type, paletteName, x, y, size) {
    const img = build(type, paletteName);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(x), Math.round(y), Math.round(size), Math.round(size));
  }

  global.Sprites = { draw, build, SHAPES };
})(window);
