// Hand-crafted cute 16x16 matrix pixel-art characters (compact, symmetrical, crisp!)
// Plus animated opening chests, pixel 2027 sign, pixel angry/sad/handshake/heart icons!

window.PixelArt = (function () {
  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
  }

  // Paint a string[] pixel matrix centered horizontally at cx, bottom edge at baseY
  function drawMatrix(ctx, cx, baseY, rows, palette, scale = 1, flipX = false) {
    const h = rows.length;
    const w = rows[0].length;
    const ox = Math.round(cx - (w * scale) / 2);
    const oy = Math.round(baseY - h * scale);
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < w; x++) {
        const ch = row[flipX ? w - 1 - x : x];
        if (ch === '.' || !palette[ch]) continue;
        px(ctx, ox + x * scale, oy + y * scale, scale, scale, palette[ch]);
      }
    }
    return { ox, oy, w: w * scale, h: h * scale };
  }

  // Ground pixel textures (16x16 chunky indie-RPG tiles)
  function drawGroundTile(ctx, tx, ty, season, seed) {
    const s = seed;
    if (season === 'winter' || season === 'newyear') {
      if (s > 0.85) { px(ctx, tx + 3, ty + 6, 4, 1, '#bccde6'); px(ctx, tx + 4, ty + 5, 2, 1, '#fff'); }
      else if (s < 0.14) { px(ctx, tx + 9, ty + 11, 5, 2, '#b6c9e6'); }
      else if (s > 0.48 && s < 0.55) { px(ctx, tx + 6, ty + 3, 2, 2, '#f0f6ff'); }
    } else if (season === 'thaw') {
      if (s > 0.78) px(ctx, tx + 2, ty + 5, 6, 3, '#e4eff7');
      else if (s < 0.22) { px(ctx, tx + 4, ty + 9, 2, 2, '#628f5e'); px(ctx, tx + 7, ty + 10, 1, 2, '#82b579'); }
    } else if (season === 'spring') {
      if (s > 0.70) { px(ctx, tx + 3, ty + 8, 1, 3, '#2a5e34'); px(ctx, tx + 5, ty + 9, 1, 2, '#4e9c49'); }
      if (s > 0.90) { px(ctx, tx + 11, ty + 5, 2, 2, '#f78bb3'); px(ctx, tx + 11, ty + 5, 1, 1, '#ffe885'); }
      else if (s < 0.09) { px(ctx, tx + 4, ty + 4, 2, 2, '#ffd94a'); }
    } else if (season === 'summer') {
      if (s > 0.68) { px(ctx, tx + 2, ty + 7, 1, 3, '#215427'); px(ctx, tx + 4, ty + 6, 1, 4, '#3b873b'); }
      if (s > 0.91) { px(ctx, tx + 10, ty + 10, 2, 2, '#ffd94a'); }
    } else if (season === 'storm') {
      if (s > 0.66) { px(ctx, tx + 2, ty + 6, 3, 2, '#243330'); px(ctx, tx + 4, ty + 5, 2, 2, '#3a5c3e'); }
      else if (s < 0.16) { px(ctx, tx + 6, ty + 9, 4, 2, '#4a5a69'); }
    } else if (season === 'autumn' || season === 'late_autumn') {
      if (s > 0.72) { px(ctx, tx + 3, ty + 8, 2, 2, '#b8532a'); px(ctx, tx + 5, ty + 9, 2, 1, '#e39632'); }
    }
  }

  function drawCobblePatch(ctx, x, y, w, h, season, seed) {
    const isDark = season === 'storm';
    const isSnow = season === 'winter' || season === 'newyear';
    px(ctx, x, y, w, h, isDark ? '#161820' : '#332d29');
    px(ctx, x + 1, y + 1, w - 2, h - 2, isDark ? '#38404d' : (isSnow ? '#8591a6' : '#706c64'));
    px(ctx, x + 1, y + 1, w - 3, 2, isDark ? '#546070' : (isSnow ? '#b0bdd1' : '#969086'));
    if (seed > 0.74 && !isSnow) px(ctx, x, y + h - 2, 3, 2, isDark ? '#345e32' : '#4e8541');
    if (seed < 0.18 && isSnow) px(ctx, x + 1, y + 1, 4, 2, '#e8f0fa');
  }

  // Hand-crafted 16x16 adorable chibi sprite matrices!
  const HIM_IDLE = [
    '....OOOOOOOO....',
    '..OOHhHHHHhHOO..',
    '.OHhHHHHHHHHhHO.',
    '.OHhHSSHHSSHhHO.',
    '.OHHSSESSSESSHO.',
    '.OOSBSSssSSBSSO.',
    '..OSSSSSSSSSSO..',
    '...OOTTTTTTOO...',
    '..OTTTtTTtTTTO..',
    '..OATTTTTTTTAO..',
    '..OOTtTTTTtTOO..',
    '...OOTTTTTTOO...',
    '...OOPPPPPPOO...',
    '...OOPO..OPOO...',
    '...OOFF..FFOO...',
    '...OOWW..WWOO...',
  ];

  const HIM_WALK_A = [
    '....OOOOOOOO....',
    '..OOHhHHHHhHOO..',
    '.OHhHHHHHHHHhHO.',
    '.OHhHSSHHSSHhHO.',
    '.OHHSSESSSESSHO.',
    '.OOSBSSssSSBSSO.',
    '..OSSSSSSSSSSO..',
    '...OOTTTTTTOO...',
    '..OTTTtTTtTTTO..',
    '..OATTTTTTTTAO..',
    '..OOTtTTTTtTOO..',
    '...OOTTTTTTOO...',
    '...OOPPPPPPOO...',
    '..OOPOO..OOPO...',
    '..OOFFO...OOFO..',
    '..OOWWO...OOWO..',
  ];

  const HIM_WALK_B = [
    '....OOOOOOOO....',
    '..OOHhHHHHhHOO..',
    '.OHhHHHHHHHHhHO.',
    '.OHhHSSHHSSHhHO.',
    '.OHHSSESSSESSHO.',
    '.OOSBSSssSSBSSO.',
    '..OSSSSSSSSSSO..',
    '...OOTTTTTTOO...',
    '..OTTTtTTtTTTO..',
    '..OATTTTTTTTAO..',
    '..OOTtTTTTtTOO..',
    '...OOTTTTTTOO...',
    '...OOPPPPPPOO...',
    '...OPOO..OOPOO..',
    '..OFOO...OFFOO..',
    '..OWOO...OWWOO..',
  ];

  const HER_IDLE = [
    '................',
    '...OOOOOOOOOO...',
    '..OOHhHHHHhHOO..',
    '.OHhHHHHHHHHhHO.',
    '.OHhHSSSSSSSHhO.',
    '.OHHSSESSSESSHO.',
    '.OHHSBSSSSBSbHO.',
    '.OHHOSSSSSSOHHO.',
    '.OHhOTTTTTTOhHO.',
    '.OHhATTTTTTAhHO.',
    '.OHhOTtTTtTOhHO.',
    '..O.OTTTTTTO.O..',
    '....OOPPPPOO....',
    '....OOP..POO....',
    '....OOF..FOO....',
    '....OOW..WOO....',
  ];

  const HER_WALK_A = [
    '................',
    '...OOOOOOOOOO...',
    '..OOHhHHHHhHOO..',
    '.OHhHHHHHHHHhHO.',
    '.OHhHSSSSSSSHhO.',
    '.OHHSSESSSESSHO.',
    '.OHHSBSSSSBSbHO.',
    '.OHHOSSSSSSOHHO.',
    '.OHhOTTTTTTOhHO.',
    '.OHhATTTTTTAhHO.',
    '.OHhOTtTTtTOhHO.',
    '..O.OTTTTTTO.O..',
    '....OOPPPPOO....',
    '...OOPO..OPO....',
    '...OOFO..OFO....',
    '...OOWO..OWO....',
  ];

  const HER_WALK_B = [
    '................',
    '...OOOOOOOOOO...',
    '..OOHhHHHHhHOO..',
    '.OHhHHHHHHHHhHO.',
    '.OHhHSSSSSSSHhO.',
    '.OHHSSESSSESSHO.',
    '.OHHSBSSSSBSbHO.',
    '.OHHOSSSSSSOHHO.',
    '.OHhOTTTTTTOhHO.',
    '.OHhATTTTTTAhHO.',
    '.OHhOTtTTtTOhHO.',
    '..O.OTTTTTTO.O..',
    '....OOPPPPOO....',
    '....OPO..OOPO...',
    '....OFO..OOFO...',
    '....OWO..OOWO...',
  ];

  function drawCharacter(ctx, cx, baseY, opts) {
    const {
      role = 'him',
      outfit = {},
      mood = 'holding_happy',
      walkPhase = 0,
      isWalking = false,
      facing = 1,
      reachDir = 0,
      clap = false,
      scale = 1,
      time = 0,
    } = opts;

    const isHer = role === 'her';
    const skin = '#f7ceb3';
    const blink = Math.sin(time * 0.9 + (isHer ? 2.1 : 0)) > 0.985 || mood === 'kiss';
    const hasBlush = ['meet_shy', 'holding_question', 'holding_happy', 'joyful_holding', 'masks_happy', 'festive_holding', 'kiss', 'clap'].includes(mood) && !outfit.mask;

    const palette = {
      O: '#14101c',
      H: isHer ? '#4e2f24' : '#785239',
      h: isHer ? '#754a3a' : '#9c6e4e',
      S: outfit.mask ? '#f5f7fc' : skin,
      s: outfit.mask ? '#f5f7fc' : skin,
      E: blink ? skin : '#1d1412',
      B: hasBlush ? '#f090a8' : (outfit.mask ? '#f5f7fc' : skin),
      b: hasBlush ? '#f090a8' : (outfit.mask ? '#f5f7fc' : skin),
      T: outfit.top || (isHer ? '#ece8df' : '#3a5e3c'),
      t: outfit.topDk || outfit.topMid || (isHer ? '#cfc9be' : '#264028'),
      A: skin,
      P: outfit.skirt ? '#f5f3ee' : (outfit.pants || '#232630'),
      F: outfit.shoes || '#262930',
      W: '#f0f3f7',
    };

    // White clay mask overlay: keep skin around eyes & smile!
    if (outfit.mask) {
      palette.E = '#1f1613';
    }
    // Fluffy grey spa headband (Oct 2)
    if (outfit.headband) {
      palette.H = '#c5c8d1';
      palette.h = '#e4e7ee';
    }

    const walkStep = isWalking ? (Math.sin(walkPhase) > 0 ? 1 : 2) : 0;
    const rows = isHer
      ? (walkStep === 1 ? HER_WALK_A : (walkStep === 2 ? HER_WALK_B : HER_IDLE))
      : (walkStep === 1 ? HIM_WALK_A : (walkStep === 2 ? HIM_WALK_B : HIM_IDLE));

    // Ground shadow
    ctx.fillStyle = 'rgba(12, 10, 20, 0.34)';
    ctx.fillRect(Math.round(cx - 5 * scale), Math.round(baseY - 1 * scale), Math.round(10 * scale), Math.round(2 * scale));

    const bob = isWalking ? (Math.abs(Math.sin(walkPhase)) > 0.5 ? -scale : 0) : 0;
    const box = drawMatrix(ctx, cx, baseY + bob, rows, palette, scale, facing < 0);

    // Subtle outfit accessories aligned cleanly to the 16x16 box!
    const u = scale;
    const p = (gx, gy, gw, gh, col) => px(ctx, box.ox + gx * u, box.oy + gy * u, gw * u, gh * u, col);

    // Scarf
    if (outfit.scarf) {
      p(4, 7, 8, 2, outfit.scarf);
      p(9, 8, 2, 3, outfit.scarf);
    }
    // Pearl necklace (June 7)
    if (outfit.pearl) {
      p(5, 8, 1, 1, '#fff');
      p(6, 9, 4, 1, '#fff');
      p(10, 8, 1, 1, '#fff');
    }
    // Sunglasses (April 25)
    if (outfit.sunglasses) {
      const sc = outfit.sunglassesColor || '#261d2e';
      p(4, 4, 3, 2, '#14101c'); p(5, 4, 1, 1, sc);
      p(9, 4, 3, 2, '#14101c'); p(10, 4, 1, 1, sc);
      p(7, 4, 2, 1, '#14101c');
      if (!isHer) p(7, 5, 1, 2, '#fff'); // tiny price tag!
    }
    // Clear round glasses
    if (outfit.glasses && !outfit.sunglasses) {
      p(4, 3, 3, 1, '#cad6e0'); p(4, 6, 3, 1, '#cad6e0');
      p(9, 3, 3, 1, '#cad6e0'); p(9, 6, 3, 1, '#cad6e0');
      p(7, 4, 2, 1, '#cad6e0');
    }
    // Crossbody strap
    if (outfit.strap) {
      const sc = outfit.strapColor || '#4d5248';
      p(5, 7, 1, 1, sc); p(6, 8, 1, 1, sc); p(7, 9, 1, 1, sc); p(8, 10, 1, 1, sc);
    }
    // Graphic tee orange stripe (May 21)
    if (outfit.graphic) {
      p(5, 9, 6, 1, '#d4623b');
    }
    // Leopard pant spots (June 11)
    if (outfit.leopard) {
      p(5, 12, 1, 1, '#3d3d3a'); p(9, 13, 1, 1, '#3d3d3a');
    }
    // Mask mouth opening on Oct 2
    if (outfit.mask) {
      p(6, 6, 4, 1, '#751f2b');
      p(7, 6, 2, 1, '#ffffff');
    }
    // Angry furrowed brows!
    if (mood === 'angry') {
      p(5, 3, 2, 1, '#14101c'); p(6, 4, 1, 1, '#14101c');
      p(9, 3, 2, 1, '#14101c'); p(9, 4, 1, 1, '#14101c');
      p(6, 6, 4, 1, '#9c3e3a');
    }
    // Holding hands reaching pixel arm
    if (reachDir === 1) {
      p(12, 9, 3, 2, '#14101c');
      p(13, 9, 2, 1, skin);
    } else if (reachDir === -1) {
      p(1, 9, 3, 2, '#14101c');
      p(1, 9, 2, 1, skin);
    }
    // Clapping high-five raised arm!
    if (clap) {
      const rx = facing >= 0 ? 12 : 2;
      p(rx, 4, 2, 5, '#14101c');
      p(rx, 4, 1, 2, skin);
    }

    return {
      headTopY: box.oy + bob,
      handY: box.oy + 9 * u + bob,
      cx,
    };
  }

  function drawCouple(ctx, centerX, baseY, opts) {
    const {
      outfitKey = 'winter_default',
      mood = 'holding_happy',
      gap = null,
      isWalking = false,
      walkPhase = 0,
      scale = 1,
      time = 0,
      showEffects = true,
    } = opts;

    const outfit = window.OUTFITS[outfitKey] || window.OUTFITS.winter_default;
    const isHolding = ['holding_question', 'holding_happy', 'joyful_holding', 'masks_happy', 'festive_holding'].includes(mood);
    const isAngry = mood === 'angry';
    const isKiss = mood === 'kiss';
    const isClap = mood === 'clap';

    let halfGap;
    if (gap !== null) halfGap = gap / 2;
    else if (isKiss) halfGap = 5.5 * scale;
    else if (isClap) halfGap = 7.5 * scale;
    else if (isHolding) halfGap = 8 * scale;
    else if (mood === 'meet_shy') halfGap = 9.5 * scale;
    else if (isAngry) halfGap = 12 * scale;
    else halfGap = 14 * scale;

    const himX = Math.round(centerX - halfGap);
    const herX = Math.round(centerX + halfGap);

    const him = drawCharacter(ctx, himX, baseY, {
      role: 'him',
      outfit: outfit.him,
      mood,
      walkPhase,
      isWalking,
      facing: isAngry ? -1 : 1,
      reachDir: isHolding && halfGap <= 9 * scale ? 1 : 0,
      clap: isClap,
      scale,
      time,
    });

    const her = drawCharacter(ctx, herX, baseY, {
      role: 'her',
      outfit: outfit.her,
      mood,
      walkPhase: walkPhase + 1.0,
      isWalking,
      facing: isAngry ? 1 : -1,
      reachDir: isHolding && halfGap <= 9 * scale ? -1 : 0,
      clap: isClap,
      scale,
      time,
    });

    if (showEffects) {
      if (isClap) {
        drawSparkle(ctx, Math.round(centerX), him.headTopY + 2 * scale, Math.sin(time * 12) > 0 ? '#ffd94a' : '#fff', scale);
        drawPixelHeart(ctx, Math.round(centerX), him.headTopY - 6 * scale + Math.round(Math.sin(time * 4) * scale), '#ff4d79', scale);
      } else if (isKiss) {
        drawPixelHeart(ctx, Math.round(centerX), him.headTopY - 5 * scale + Math.round(Math.sin(time * 4) * scale), '#ff426b', scale);
      } else if (mood === 'holding_question') {
        const b1 = Math.round(Math.sin(time * 4.5) * 1.5 * scale);
        const b2 = Math.round(Math.sin(time * 4.5 + 1.5) * 1.5 * scale);
        drawPixelQ(ctx, himX - scale, him.headTopY - 7 * scale + b1, scale);
        drawPixelQ(ctx, herX + scale, her.headTopY - 7 * scale + b2, scale);
      } else if (isAngry) {
        drawAngerMark(ctx, himX - 6 * scale, him.headTopY + 2 * scale, scale);
        drawAngerMark(ctx, herX + 6 * scale, her.headTopY + 2 * scale, scale);
      } else if (isHolding) {
        const hy = Math.round((him.handY + her.handY) / 2);
        px(ctx, Math.round(centerX) - scale * 0.5, hy, scale, scale, Math.sin(time * 6) > 0 ? '#ffd94a' : '#ff9ec7');
        drawPixelHeart(ctx, Math.round(centerX), him.headTopY - 6 * scale + Math.round(Math.sin(time * 3) * scale), mood === 'festive_holding' ? '#ffd94a' : '#ff4d79', scale);
      } else if (mood === 'meet_shy') {
        drawSparkle(ctx, Math.round(centerX), him.headTopY - 5 * scale + Math.round(Math.sin(time * 4) * scale), '#ffe156', scale);
      }
    }

    return { him, her };
  }

  function drawPixelHeart(ctx, cx, cy, color = '#ff4d79', s = 1) {
    const map = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
    const ox = Math.round(cx - (7 * s) / 2);
    const oy = Math.round(cy - (6 * s) / 2);
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 7; x++) {
        if (map[y][x] === '1') px(ctx, ox + x * s, oy + y * s, s, s, color);
      }
    }
    px(ctx, ox + 1 * s, oy + 1 * s, s, s, '#fff');
  }

  function drawPixelQ(ctx, cx, cy, s = 1) {
    const map = ['01110', '11011', '00011', '00110', '00100', '00000', '00100'];
    const ox = Math.round(cx - (5 * s) / 2);
    const oy = Math.round(cy - (7 * s) / 2);
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 5; x++) {
        if (map[y][x] === '1') px(ctx, ox + x * s - 1, oy + y * s - 1, s + 2, s + 2, '#14101c');
      }
    }
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 5; x++) {
        if (map[y][x] === '1') px(ctx, ox + x * s, oy + y * s, s, s, '#ffd94a');
      }
    }
  }

  function drawAngerMark(ctx, x, y, s = 1) {
    px(ctx, x - 2 * s, y - s, s, s, '#ff334b');
    px(ctx, x - s, y - 2 * s, s, s, '#ff334b');
    px(ctx, x + s, y - 2 * s, s, s, '#ff334b');
    px(ctx, x + 2 * s, y - s, s, s, '#ff334b');
  }

  function drawSparkle(ctx, cx, cy, color = '#ffe873', s = 1) {
    px(ctx, cx, cy - 2 * s, s, 5 * s, color);
    px(ctx, cx - 2 * s, cy, 5 * s, s, color);
  }

  // Animated opening treasure chest
  function drawChest(ctx, x, y, opts) {
    x = Math.round(x); y = Math.round(y);
    const { openProgress = 0, active = false, visited = false, isEmpty = false, time = 0 } = opts;

    if (active || openProgress > 0.05) {
      const pulse = 18 + Math.sin(time * 4.5) * 3 + openProgress * 10;
      const g = ctx.createRadialGradient(x, y - 7, 2, x, y - 7, pulse);
      g.addColorStop(0, isEmpty ? 'rgba(170,200,255,0.5)' : 'rgba(255,224,96,0.78)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y - 7, pulse, 0, Math.PI * 2); ctx.fill();
    }

    px(ctx, x - 10, y - 1, 20, 3, 'rgba(10,8,18,0.34)');
    const body = isEmpty ? '#5e708a' : '#ad5e23';
    const bodyDk = isEmpty ? '#404e63' : '#7a3f15';
    const lid = isEmpty ? '#8094b2' : '#db8939';
    const trim = isEmpty ? '#d7e3f5' : '#ffd94a';

    px(ctx, x - 10, y - 11, 20, 11, '#14101c');
    px(ctx, x - 9, y - 10, 18, 9, body);
    px(ctx, x - 9, y - 4, 18, 3, bodyDk);
    px(ctx, x - 6, y - 10, 2, 9, trim);
    px(ctx, x + 4, y - 10, 2, 9, trim);

    if (openProgress > 0.1) {
      const glowH = Math.round(5 + openProgress * 12);
      const rayGrad = ctx.createLinearGradient(x, y - 10, x, y - 11 - glowH);
      rayGrad.addColorStop(0, 'rgba(255,235,120,0.92)');
      rayGrad.addColorStop(1, 'rgba(255,235,120,0)');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 10);
      ctx.lineTo(x - 13, y - 11 - glowH);
      ctx.lineTo(x + 13, y - 11 - glowH);
      ctx.lineTo(x + 8, y - 10);
      ctx.closePath();
      ctx.fill();

      px(ctx, x - 8, y - 11, 16, 3, '#2b1b0e');
      px(ctx, x - 6, y - 11, 12, 2, '#ffea75');
      const lift = Math.round(openProgress * 8);
      px(ctx, x - 10, y - 13 - lift, 20, 6, '#14101c');
      px(ctx, x - 9, y - 12 - lift, 18, 4, lid);
      px(ctx, x - 6, y - 12 - lift, 2, 4, trim);
      px(ctx, x + 4, y - 12 - lift, 2, 4, trim);
      if (openProgress > 0.5) drawSparkle(ctx, x + 5, y - 18 - Math.round(Math.sin(time * 6)), '#fff5a5');
    } else {
      px(ctx, x - 10, y - 16, 20, 6, '#14101c');
      px(ctx, x - 9, y - 15, 18, 4, lid);
      px(ctx, x - 9, y - 11, 18, 1, trim);
      px(ctx, x - 6, y - 15, 2, 5, trim);
      px(ctx, x + 4, y - 15, 2, 5, trim);
      px(ctx, x - 2, y - 11, 4, 4, '#14101c');
      px(ctx, x - 1, y - 10, 2, 2, trim);
    }

    if (visited) {
      px(ctx, x + 5, y - 20, 6, 6, '#14101c');
      px(ctx, x + 6, y - 19, 4, 4, '#4fb866');
      px(ctx, x + 7, y - 17, 1, 1, '#fff');
      px(ctx, x + 8, y - 18, 1, 1, '#fff');
    } else if (active && openProgress < 0.1) {
      drawSparkle(ctx, x, y - 21 + Math.round(Math.sin(time * 5)), '#ffe66d');
    }
  }

  function drawPineTree(ctx, x, y, snowy = true) {
    x = Math.round(x); y = Math.round(y);
    px(ctx, x - 8, y - 2, 16, 3, 'rgba(10,8,18,0.28)');
    px(ctx, x - 2, y - 6, 4, 6, '#593927');
    const d = snowy ? '#1d4d47' : '#1b4f30';
    const m = snowy ? '#2e7368' : '#2e7a48';
    for (let i = 0; i < 3; i++) {
      const hw = 12 - i * 3;
      const ly = y - 12 - i * 7;
      px(ctx, x - hw - 1, ly - 1, (hw + 1) * 2, 8, '#14101c');
      px(ctx, x - hw, ly, hw * 2, 6, d);
      px(ctx, x - hw + 2, ly - 1, (hw - 2) * 2, 5, m);
      if (snowy) px(ctx, x - hw + 2, ly - 2, (hw - 2) * 2, 2, '#f0f6ff');
    }
  }

  function drawChristmasTree(ctx, x, y, time) {
    drawPineTree(ctx, x, y, false);
    const bulbs = [[-6, -10, '#ff4d6d'], [5, -9, '#ffd94a'], [-1, -14, '#4cc9f0'], [-4, -19, '#ffd94a'], [4, -20, '#ff6b9d']];
    bulbs.forEach(([dx, dy, c], i) => px(ctx, x + dx, y + dy, 2, 2, Math.sin(time * 5 + i) > -0.2 ? c : '#244732'));
    drawSparkle(ctx, x, y - 31, '#ffe66d');
  }

  function drawRoundTree(ctx, x, y, dark, mid, light, trunk = '#593927') {
    x = Math.round(x); y = Math.round(y);
    px(ctx, x - 9, y - 2, 18, 3, 'rgba(10,8,18,0.26)');
    px(ctx, x - 2, y - 9, 4, 9, trunk);
    px(ctx, x - 10, y - 22, 20, 14, '#14101c');
    px(ctx, x - 8, y - 26, 16, 20, '#14101c');
    px(ctx, x - 9, y - 21, 18, 12, dark);
    px(ctx, x - 7, y - 25, 14, 18, mid);
    px(ctx, x - 5, y - 24, 8, 6, light);
  }

  function drawHouse(ctx, x, y, season = 'winter') {
    x = Math.round(x); y = Math.round(y);
    const roof = season === 'winter' || season === 'newyear' ? '#dbe6f5' : (season === 'storm' ? '#3d4c59' : (season === 'autumn' || season === 'late_autumn' ? '#8f3f2b' : '#9c4338'));
    const roofHi = season === 'winter' || season === 'newyear' ? '#ffffff' : (season === 'storm' ? '#586c7d' : (season === 'autumn' || season === 'late_autumn' ? '#b85a3d' : '#c25e4f'));
    const wall = season === 'storm' ? '#5d6170' : '#d9cfb8';
    px(ctx, x - 22, y - 2, 44, 4, 'rgba(10,8,18,0.32)');
    px(ctx, x - 18, y - 20, 36, 20, '#14101c');
    px(ctx, x - 17, y - 19, 34, 18, wall);
    px(ctx, x - 13, y - 14, 7, 7, '#14101c'); px(ctx, x - 12, y - 13, 5, 5, '#ffd15c');
    px(ctx, x + 6, y - 14, 7, 7, '#14101c'); px(ctx, x + 7, y - 13, 5, 5, '#ffd15c');
    px(ctx, x - 4, y - 10, 8, 10, '#6b422a');
    px(ctx, x - 21, y - 28, 42, 9, '#14101c'); px(ctx, x - 20, y - 27, 40, 7, roof);
    px(ctx, x - 17, y - 34, 34, 7, '#14101c'); px(ctx, x - 16, y - 33, 32, 5, roofHi);
  }

  function drawLampPost(ctx, x, y, glow = true) {
    x = Math.round(x); y = Math.round(y);
    px(ctx, x - 1, y - 20, 2, 20, '#444b5e');
    px(ctx, x - 3, y - 24, 6, 4, '#14101c');
    px(ctx, x - 2, y - 23, 4, 2, '#ffea80');
    if (glow) {
      const g = ctx.createRadialGradient(x, y - 22, 1, x, y - 22, 22);
      g.addColorStop(0, 'rgba(255,228,120,0.4)');
      g.addColorStop(1, 'rgba(255,228,120,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y - 22, 22, 0, Math.PI * 2); ctx.fill();
    }
  }

  const PIXEL_DIGITS = {
    '0': ['111', '101', '101', '101', '111'],
    '2': ['111', '001', '111', '100', '111'],
    '6': ['111', '100', '111', '101', '111'],
    '7': ['111', '001', '010', '010', '010'],
  };

  function drawSign(ctx, x, y, text) {
    x = Math.round(x); y = Math.round(y);
    const is2027 = text === '2027';
    px(ctx, x - 14, y - 14, 3, 14, '#14101c');
    px(ctx, x + 11, y - 14, 3, 14, '#14101c');
    const bw = is2027 ? 38 : 32;
    const bh = is2027 ? 17 : 15;
    px(ctx, x - bw / 2, y - 14 - bh, bw, bh, '#14101c');
    px(ctx, x - bw / 2 + 1, y - 13 - bh, bw - 2, bh - 2, is2027 ? '#3d2852' : '#9c6e44');
    if (is2027) {
      px(ctx, x - bw / 2 + 1, y - 13 - bh, bw - 2, 1, '#ffd94a');
      px(ctx, x - bw / 2 + 1, y - 16, bw - 2, 1, '#ffd94a');
    }
    text.split('').forEach((ch, ci) => {
      const mat = PIXEL_DIGITS[ch];
      if (!mat) return;
      const dx = Math.round(x - 15 + ci * 8 + (is2027 ? 1 : 0));
      const dy = Math.round(y - 14 - bh + 4);
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 3; c++) {
          if (mat[r][c] === '1') px(ctx, dx + c * 2, dy + r * 2, 2, 2, is2027 ? '#ffd94a' : '#1f1208');
        }
      }
    });
  }

  function drawSnowman(ctx, x, y) {
    x = Math.round(x); y = Math.round(y);
    px(ctx, x - 4, y - 6, 8, 6, '#14101c'); px(ctx, x - 3, y - 5, 6, 4, '#edf4ff');
    px(ctx, x - 3, y - 11, 6, 5, '#14101c'); px(ctx, x - 2, y - 10, 4, 3, '#fff');
    px(ctx, x - 2, y - 6, 5, 1, '#e63946');
  }

  function drawPixelAngrySmiley(ctx, cx, cy, s = 2) {
    const face = ['00111111100','01222222210','12222222221','12322222321','12232223221','12232223221','12222222221','12223332221','12232223221','01222222210','00111111100'];
    const cols = { '1': '#14101c', '2': '#e64545', '3': '#1c0c0c' };
    const ox = Math.round(cx - (11 * s) / 2), oy = Math.round(cy - (11 * s) / 2);
    for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) if (face[y][x] !== '0') px(ctx, ox + x * s, oy + y * s, s, s, cols[face[y][x]]);
    px(ctx, ox + 2 * s, oy + 2 * s, s, s, '#ff9494');
  }

  function drawPixelSadSmiley(ctx, cx, cy, s = 2) {
    const face = ['00111111100','01222222210','12222222221','12232223221','12222222221','12242224221','12222222221','12223332221','12232223221','01222222210','00111111100'];
    const cols = { '1': '#14101c', '2': '#ffd15c', '3': '#1c1821', '4': '#64b5f6' };
    const ox = Math.round(cx - (11 * s) / 2), oy = Math.round(cy - (11 * s) / 2);
    for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) if (face[y][x] !== '0') px(ctx, ox + x * s, oy + y * s, s, s, cols[face[y][x]]);
  }

  function drawPixelHandshake(ctx, cx, cy, s = 2) {
    const map = ['00001111000011110000','01112222111133331110','12222222333333333321','12222233322223333321','01112223222232221110','00001112233221110000','00000011111111000000'];
    const cols = { '1': '#14101c', '2': '#f5cbb0', '3': '#d49a79' };
    const ox = Math.round(cx - (20 * s) / 2), oy = Math.round(cy - (7 * s) / 2);
    for (let y = 0; y < 7; y++) for (let x = 0; x < 20; x++) if (map[y][x] !== '0') px(ctx, ox + x * s, oy + y * s, s, s, cols[map[y][x]]);
  }

  return {
    drawGroundTile, drawCobblePatch, drawCharacter, drawCouple,
    drawPixelHeart, drawSparkle, drawPineTree, drawChristmasTree,
    drawRoundTree, drawHouse, drawLampPost, drawSign, drawSnowman,
    drawChest, drawPixelAngrySmiley, drawPixelSadSmiley, drawPixelHandshake,
  };
})();
