// Top-Down Authentic Microgreen Tray Simulation
// Accurate to real microgreens: sunflower cotyledons with seed hulls, purple radish, broccoli, alfalfa, wheatgrass
// Features: Ribbed black agro-tray, bump bounce animation on skin switch, carousel touch lock
class PixelWheatgrassTray {
  constructor(canvas, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;

    this.width = canvas.width;
    this.height = canvas.height;

    // Top boundary: tallest grass tips reach right to HUD interface
    this.trayTop = 26;
    // Bottom boundary of lawn leaving room for ribbed agro-tray facade & base
    // Raised so the tray bottom stays visible above the bottom nav bar
    this.trayBottom = 284;

    this.time = 0;
    this.theme = 'day';
    this.touchCount = 0;

    // Active Tray Skin
    this.traySkin = 'wheatgrass';
    this.carouselActive = false;
    this.isLocked = false;
    this.onLockedTouch = null;

    // Upgrades multipliers
    this.pointMultiplier = 1.0;
    this.goldSproutLevel = 0;
    this.luckyCloverLevel = 0;

    // Microgreen Plants & Decorative Elements
    this.blades = [];
    this.clovers = [];
    this.dewDrops = [];
    this.sparkles = [];

    // Rare pixel butterfly visitor (~once a minute, tap it for a coin)
    this.butterfly = null;
    this.butterflyTimer = 22 + Math.random() * 18;

    // Pre-rendered static soil carpet
    this.baseTexture = null;

    // Spatial grid for fast collision
    this.gridSize = 12;
    this.gridCols = Math.ceil(this.width / this.gridSize);
    this.gridRows = Math.ceil(this.height / this.gridSize);
    this.spatialGrid = [];

    this.init();
  }

  init() {
    this.ctx.imageSmoothingEnabled = false;
    this.buildBaseTexture();
    this.generateWheatgrassLawn();
    this.generateClovers();
    this.generateDewDrops();
  }

  // Switch skin, rebuild microgreen canopy and trigger physical bump bounce
  setTraySkin(skinId, bump = true) {
    this.traySkin = skinId;
    this.buildBaseTexture();
    this.generateWheatgrassLawn();
    this.generateClovers();
    if (bump) {
      this.triggerBumpBounce();
    }
  }

  // Physical bump/pop bounce animation when flipping skins
  triggerBumpBounce() {
    const cx = this.width / 2;
    for (const b of this.blades) {
      // Elastic upward & radial spring pop
      b.vy = -3.2 - Math.random() * 2.4;
      b.vx = (b.rootX - cx) * 0.035 + (Math.random() - 0.5) * 2.0;
    }
    for (const cl of this.clovers) {
      cl.vr = (Math.random() - 0.5) * 0.6;
    }
    // Spawn playful burst of dew sparkles
    for (let i = 0; i < 18; i++) {
      this.spawnSparkle(
        15 + Math.random() * (this.width - 30),
        this.trayTop + 20 + Math.random() * (this.trayBottom - this.trayTop - 40),
        (Math.random() - 0.5) * 2,
        -1.5 - Math.random() * 1.5
      );
    }
  }

  getThemeColors() {
    // Rich green fertile microgreen soil & hydroponic agro-tray
    const skinThemes = {
      wheatgrass: {
        soil: '#1c3e22',
        dither: ['#244e2c', '#2e6238', '#3a7846', '#4a8e58'],
        blotch: ['#224c28', '#387342']
      },
      sunflower: {
        soil: '#1e4226',
        dither: ['#265230', '#32683c', '#3e7e4a', '#4e945c'],
        blotch: ['#264e2c', '#3c7a42']
      },
      wheat: {
        soil: '#223c20',
        dither: ['#2a4c28', '#366034', '#467642', '#588e54'],
        blotch: ['#2e4e2c', '#4a6e42']
      },
      broccoli: {
        soil: '#1a3a20',
        dither: ['#224a2a', '#2c5e34', '#387240', '#488c52'],
        blotch: ['#1e4626', '#346c3e']
      },
      alfalfa: {
        soil: '#1c3e24',
        dither: ['#244e2e', '#30643a', '#3e7c48', '#4e965a'],
        blotch: ['#224a2c', '#387444']
      },
      radish: {
        soil: '#1e3824',
        dither: ['#26462e', '#32583a', '#406c4a', '#50845c'],
        blotch: ['#243c2c', '#385e44']
      }
    };

    const s = skinThemes[this.traySkin] || skinThemes.wheatgrass;

    // Header background colors per Time of Day
    const timeHeaders = {
      day: {
        headerBg: '#dfa838',     // Тёплый солнечный золотой фон
        headerBorder: '#fbf236', // Золотая кайма
        ditherCol: '#c8922a'
      },
      sunset: {
        headerBg: '#421a30',     // Закатный сливовый/пурпурный
        headerBorder: '#642442',
        ditherCol: '#301222'
      },
      night: {
        headerBg: '#1b415a',     // Ночной глубокий синий
        headerBorder: '#2c6284',
        ditherCol: '#143144'
      }
    };
    const tCols = timeHeaders[this.theme] || timeHeaders.day;

    return {
      headerBg: tCols.headerBg,
      headerBorder: tCols.headerBorder,
      headerDither: tCols.ditherCol,
      trayRim: '#121416',
      trayRib: '#1c2024',
      trayHi: '#2e343a',
      facadeDark: '#0a0c0e',
      facadePlank: '#161a1e',
      ...s
    };
  }

  // Pre-render static base: Time-of-day UI header + Soil underbed
  buildBaseTexture() {
    const t = document.createElement('canvas');
    t.width = this.width;
    t.height = this.height;
    const c = t.getContext('2d');
    const cols = this.getThemeColors();

    // 1. Top interface background (changes with Day / Sunset / Night!)
    c.fillStyle = cols.headerBg;
    c.fillRect(0, 0, this.width, this.trayTop);

    c.fillStyle = cols.headerDither;
    for (let y = 2; y < this.trayTop - 2; y += 4) {
      for (let x = (y % 8 === 0 ? 0 : 2); x < this.width; x += 4) {
        c.fillRect(x, y, 2, 2);
      }
    }

    c.fillStyle = cols.headerBorder;
    c.fillRect(0, this.trayTop - 2, this.width, 2);

    // 2. Pot Soil Bed
    c.fillStyle = cols.soil;
    c.fillRect(0, this.trayTop, this.width, this.trayBottom - this.trayTop);

    for (let y = this.trayTop; y < this.trayBottom; y += 2) {
      for (let x = 0; x < this.width; x += 2) {
        if (Math.random() < 0.55) {
          c.fillStyle = cols.dither[Math.floor(Math.random() * cols.dither.length)];
          c.fillRect(x, y, 2, 2);
        }
      }
    }

    for (let i = 0; i < 40; i++) {
      const bx = Math.random() * this.width;
      const by = this.trayTop + Math.random() * (this.trayBottom - this.trayTop);
      const bw = 6 + Math.random() * 12;
      const bh = 3 + Math.random() * 5;
      c.fillStyle = cols.blotch[Math.floor(Math.random() * cols.blotch.length)];
      c.globalAlpha = 0.35 + Math.random() * 0.25;
      c.fillRect(Math.floor(bx), Math.floor(by), Math.floor(bw), Math.floor(bh));
    }
    c.globalAlpha = 1.0;

    this.baseTexture = t;
  }

  // Populate dense canopy of microgreen sprouts across the tray
  generateWheatgrassLawn() {
    this.blades = [];
    this.spatialGrid = Array.from({ length: this.gridCols * this.gridRows }, () => []);

    // Dense canopy: ~1050 microgreen plants
    const count = 1050;
    const rimW = 10;
    const lawnH = this.trayBottom - this.trayTop;

    for (let i = 0; i < count; i++) {
      const rootX = Math.random() * (this.width + 4) - 2;
      const rootY = this.trayTop + Math.random() * (lawnH + 4) - 2;

      let baseAngle = Math.random() * Math.PI * 2;
      if (rootX < rimW + 8) baseAngle = Math.PI + (Math.random() - 0.5) * 1.1;
      else if (rootX > this.width - rimW - 8) baseAngle = (Math.random() - 0.5) * 1.1;
      else if (rootY < this.trayTop + rimW + 8) baseAngle = -Math.PI / 2 + (Math.random() - 0.5) * 1.1;
      else if (rootY > this.trayBottom - rimW - 8) baseAngle = Math.PI / 2 + (Math.random() - 0.5) * 1.1;

      // Microgreen morphology - soft, elastic, succulent spring physics
      const isSunflower = (this.traySkin === 'sunflower');
      const baseLen = isSunflower ? (9 + Math.random() * 8) : (7 + Math.random() * 8);
      const stiffness = 0.042 + Math.random() * 0.022; // Softer natural return spring
      const damping = 0.915 + Math.random() * 0.025;   // High fluidity and velvety decay (feels like 120Hz ProMotion)
      const isGold = this.goldSproutLevel > 0 && Math.random() < 0.06 * this.goldSproutLevel;

      // Sunflower seed shell stuck on top (14% chance on sunflower microgreens)
      const hasSeedHull = isSunflower && Math.random() < 0.14;

      const blade = {
        id: i,
        rootX,
        rootY,
        length: baseLen,
        restX: Math.cos(baseAngle) * (baseLen * 0.46),
        restY: Math.sin(baseAngle) * (baseLen * 0.46),
        tipX: Math.cos(baseAngle) * (baseLen * 0.46),
        tipY: Math.sin(baseAngle) * (baseLen * 0.46),
        vx: 0,
        vy: 0,
        stiffness,
        damping,
        phase: Math.random() * Math.PI * 2,
        swayAmp: 0.9 + Math.random() * 1.0,
        colorTier: Math.floor(Math.random() * 4),
        isGold,
        hasSeedHull,
        hasDew: Math.random() < 0.14,
        leafRotation: Math.random() * Math.PI
      };

      this.blades.push(blade);

      const col = Math.min(this.gridCols - 1, Math.max(0, Math.floor(rootX / this.gridSize)));
      const row = Math.min(this.gridRows - 1, Math.max(0, Math.floor(rootY / this.gridSize)));
      this.spatialGrid[row * this.gridCols + col].push(blade);
    }
  }

  generateClovers() {
    this.clovers = [];
    const lawnH = this.trayBottom - this.trayTop;
    for (let i = 0; i < 16; i++) {
      this.clovers.push({
        x: 6 + Math.random() * (this.width - 12),
        y: this.trayTop + 8 + Math.random() * (lawnH - 16),
        isFourLeaf: Math.random() < Math.min(0.95, 0.2 + this.luckyCloverLevel * 0.15),
        scale: 0.9 + Math.random() * 0.4,
        rotation: Math.random() * Math.PI * 2,
        vr: 0
      });
    }
  }

  generateDewDrops() {
    this.dewDrops = [];
    const lawnH = this.trayBottom - this.trayTop;
    for (let i = 0; i < 20; i++) {
      this.dewDrops.push({
        x: Math.random() * this.width,
        y: this.trayTop + 6 + Math.random() * (lawnH - 12),
        twinkle: Math.random() * Math.PI * 2
      });
    }
  }

  // Interactive touch swiping: strictly disabled while carousel mode is open
  interactAt(touchX, touchY, vx, vy, isTouch = false) {
    if (this.carouselActive) return; // Locked from swiping during skin carousel!
    if (touchY < this.trayTop - 2 || touchY > this.trayBottom + 8) return;

    if (this.isLocked) {
      if (this.onLockedTouch) this.onLockedTouch();
      return;
    }

    const speed = Math.hypot(vx, vy);
    if (speed < 0.2) return;

    // Smooth physics: cap extreme mouse flicks to avoid jarring wood-like snapping
    const effectiveSpeed = Math.min(7.5, speed);
    const radius = 30;
    const radiusSq = radius * radius;
    let touchedCount = 0;
    let earnedPoints = 0;

    const minCol = Math.max(0, Math.floor((touchX - radius) / this.gridSize));
    const maxCol = Math.min(this.gridCols - 1, Math.floor((touchX + radius) / this.gridSize));
    const minRow = Math.max(0, Math.floor((touchY - radius) / this.gridSize));
    const maxRow = Math.min(this.gridRows - 1, Math.floor((touchY + radius) / this.gridSize));

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const cellBlades = this.spatialGrid[r * this.gridCols + c];
        for (const b of cellBlades) {
          const dx = (b.rootX + b.tipX) - touchX;
          const dy = (b.rootY + b.tipY) - touchY;
          const distSq = dx * dx + dy * dy;

          if (distSq < radiusSq) {
            const dist = Math.sqrt(distSq) || 1;
            const linearFactor = (1 - dist / radius);
            // Smooth quadratic bell curve for soft organic velvet feel
            const factor = linearFactor * linearFactor;

            const pushAwayX = (dx / dist) * (effectiveSpeed * 0.28 + 1.2);
            const pushAwayY = (dy / dist) * (effectiveSpeed * 0.28 + 1.2);
            const swipeX = (vx / (speed || 1)) * effectiveSpeed * 0.32;
            const swipeY = (vy / (speed || 1)) * effectiveSpeed * 0.32;

            b.vx += (pushAwayX + swipeX) * factor;
            b.vy += (pushAwayY + swipeY) * factor;

            touchedCount++;
            earnedPoints += (b.isGold ? 1.5 : 0.12) * this.pointMultiplier;

            if (b.hasDew && Math.random() < 0.15 && this.sparkles.length < 80) {
              this.spawnSparkle(b.rootX + b.tipX, b.rootY + b.tipY, vx * 0.2, vy * 0.2, b.isGold ? '#fbf236' : null);
            }
          }
        }
      }
    }

    for (const cl of this.clovers) {
      const cDist = Math.hypot(touchX - cl.x, touchY - cl.y);
      if (cDist < radius) {
        cl.vr += (Math.random() - 0.5) * 0.35;
        if (cl.isFourLeaf && Math.random() < 0.15) {
          earnedPoints += 5 * this.pointMultiplier;
          this.spawnSparkle(cl.x, cl.y, 0, -1, '#fbf236');
        }
      }
    }

    if (touchedCount > 0) {
      // Balanced slow progression: ~1-3 points per full swipe
      this.touchCount += Math.max(1, Math.round(earnedPoints));
      const intensity = Math.min(1.5, (touchedCount / 22) * (speed / 5));
      this.audio.triggerRustle(intensity, speed, isTouch);

      // Spawn subtle sideways-scattering essence sparks (fewer particles, scattering left/right)
      if (Math.random() < 0.7) {
        this.spawnEssenceMote(touchX, touchY, vx, vy);
      }
    }
  }

  // Sideways-scattering bio-luminescent essence motes indicating points gained
  spawnEssenceMote(touchX, touchY, vx, vy) {
    const cols = ['#99e550', '#fbf236', '#6abe30', '#ffffff', '#7cd85a'];
    const sideDir = Math.random() < 0.5 ? 1 : -1;
    this.sparkles.push({
      x: touchX + (Math.random() - 0.5) * 8,
      y: touchY + (Math.random() - 0.5) * 6,
      vx: sideDir * (1.2 + Math.random() * 2.2) + vx * 0.1,
      vy: (Math.random() - 0.5) * 1.2 - 0.3,
      life: 1.0,
      decay: 0.028 + Math.random() * 0.02,
      color: cols[Math.floor(Math.random() * cols.length)],
      size: Math.random() < 0.3 ? 2 : 1,
      isEssence: true
    });
  }

  triggerWindGust() {
    this.audio.triggerRustle(1.0, 1.6, false);
    for (const b of this.blades) {
      b.vx += 3 + Math.random() * 4;
      b.vy += (Math.random() - 0.5) * 3;
    }
    this.touchCount += Math.round(30 * this.pointMultiplier);
  }

  spawnSparkle(x, y, vx, vy, customColor = null) {
    const colors = ['#ffffff', '#cbdbfc', '#5fcde4', '#fbf236', '#99e550'];
    this.sparkles.push({
      x,
      y,
      vx: vx + (Math.random() - 0.5) * 1.2,
      vy: vy + (Math.random() - 0.5) * 1.2,
      life: 1.0,
      decay: 0.025 + Math.random() * 0.02,
      color: customColor || colors[Math.floor(Math.random() * colors.length)],
      size: Math.random() < 0.4 ? 2 : 1
    });
  }

  // Rare pixel butterfly visitor — flutters over the lawn, tap it for a coin.
  // Always a random color & flight character: flitter / drifter / jitter / percher.
  spawnButterfly() {
    const palettes = [
      { wing: '#f37922', accent: '#2b1100', body: '#202020' }, // monarch
      { wing: '#5fcde4', accent: '#1a3c8e', body: '#101c30' }, // blue morpho
      { wing: '#a860f0', accent: '#5a2c8e', body: '#1c1226' }, // violet
      { wing: '#f49ae8', accent: '#b03a92', body: '#2a1420' }, // pink
      { wing: '#fbf236', accent: '#c78a20', body: '#202010' }, // sulphur
      { wing: '#e04a3a', accent: '#7a1c14', body: '#1a0d0d' }, // red admiral
      { wing: '#8df0c0', accent: '#2e8a5e', body: '#101c16' }, // mint
    ];
    const cfg = {
      flitter: { speed: 50, bob: 2.2, flapSpeed: 26, retarget: 10, perchChance: 0,    leash: 1e9 },
      drifter: { speed: 22, bob: 1.2, flapSpeed: 14, retarget: 14, perchChance: 0.15, leash: 1e9 },
      jitter:  { speed: 72, bob: 0.5, flapSpeed: 34, retarget: 5,  perchChance: 0,    leash: 42 },
      percher: { speed: 34, bob: 1.6, flapSpeed: 18, retarget: 12, perchChance: 0.55, leash: 1e9 },
    };
    const characters = Object.keys(cfg);
    const character = characters[Math.floor(Math.random() * characters.length)];
    const p = palettes[Math.floor(Math.random() * palettes.length)];
    const fromLeft = Math.random() < 0.5;
    this.butterfly = {
      x: fromLeft ? -8 : this.width + 8,
      y: this.trayTop + 20 + Math.random() * (this.trayBottom - this.trayTop - 50),
      vx: 0, vy: 0,
      tx: 0, ty: 0,
      flap: Math.random() * Math.PI * 2,
      phase: Math.random() * Math.PI * 2,
      state: 'fly', // fly | sit | leave
      life: 16 + Math.random() * 8,
      sitTimer: 0,
      character, ...p, ...cfg[character],
    };
    this.retargetButterfly(this.butterfly);
  }

  retargetButterfly(bf) {
    let tx, ty, tries = 0;
    do {
      tx = 16 + Math.random() * (this.width - 32);
      ty = this.trayTop + 12 + Math.random() * (this.trayBottom - this.trayTop - 26);
    } while (Math.hypot(tx - bf.x, ty - bf.y) > bf.leash && ++tries < 8);
    bf.tx = tx;
    bf.ty = ty;
  }

  updateButterfly(dt) {
    this.butterflyTimer -= dt;
    if (!this.butterfly && this.butterflyTimer <= 0) {
      this.spawnButterfly();
    }
    const bf = this.butterfly;
    if (!bf) return;

    bf.flap += dt * bf.flapSpeed;
    bf.phase += dt;
    bf.life -= dt;

    if (bf.state === 'sit') {
      bf.sitTimer -= dt;
      if (bf.sitTimer <= 0) {
        bf.state = 'fly';
        this.retargetButterfly(bf);
      }
    } else {
      const steer = bf.state === 'leave' ? 4 : 2.2;
      bf.vx += (bf.tx - bf.x) * steer * dt;
      bf.vy += (bf.ty - bf.y) * steer * dt;
      const sp = Math.hypot(bf.vx, bf.vy) || 1;
      const max = bf.state === 'leave' ? 90 : bf.speed;
      if (sp > max) {
        bf.vx = (bf.vx / sp) * max;
        bf.vy = (bf.vy / sp) * max;
      }
      bf.x += bf.vx * dt;
      bf.y += bf.vy * dt + Math.sin(bf.phase * 9) * bf.bob * 8 * dt;
    }

    if (bf.state === 'fly' && Math.hypot(bf.tx - bf.x, bf.ty - bf.y) < bf.retarget) {
      if (Math.random() < bf.perchChance) {
        bf.state = 'sit';
        bf.sitTimer = 2 + Math.random() * 3;
        bf.vx = 0;
        bf.vy = 0;
      } else {
        this.retargetButterfly(bf);
      }
    }

    if (bf.state !== 'leave' && bf.life <= 0) {
      bf.state = 'leave';
      bf.tx = bf.x;
      bf.ty = this.trayTop - 30;
    }
    if (bf.state === 'leave' && bf.y < this.trayTop - 16) {
      this.butterfly = null;
      this.butterflyTimer = 45 + Math.random() * 30; // ~once a minute
    }
  }

  // Tap check — catches the butterfly, burst of sparkles, it flees upward
  tryCatchButterfly(x, y) {
    const bf = this.butterfly;
    if (!bf || bf.state === 'leave' || this.carouselActive || this.isLocked) return false;
    if (Math.hypot(x - bf.x, y - bf.y) > 12) return false;
    for (let i = 0; i < 8; i++) {
      this.spawnSparkle(bf.x, bf.y, (Math.random() - 0.5) * 3, -1 - Math.random() * 2,
        i % 2 ? bf.wing : '#ffffff');
    }
    bf.state = 'leave';
    bf.tx = bf.x;
    bf.ty = this.trayTop - 30;
    return true;
  }

  // Tiny pixel butterfly: 1px white outline, colored flapping wings, dark body
  drawButterfly() {
    const bf = this.butterfly;
    if (!bf) return;
    const ctx = this.ctx;
    const bx = Math.round(bf.x);
    const by = Math.round(bf.y);

    // Wing openness: flapping in flight, folded narrow while perched
    const open = bf.state === 'sit'
      ? 0.32 + 0.08 * Math.sin(bf.flap * 0.4)
      : 0.25 + 0.75 * Math.abs(Math.sin(bf.flap));

    const cells = new Map(); // "x,y" -> color
    const put = (x, y, c) => cells.set(`${x},${y}`, c);

    // Wing row spec [dy, dMin, dMax] — forewing wide on top, hindwing smaller below
    for (const [dy, dMin, dMax] of [[-3, 2, 5], [-2, 1, 5], [-1, 1, 5], [0, 1, 5], [1, 1, 4], [2, 1, 3], [3, 2, 3]]) {
      for (let d = dMin; d <= dMax; d++) {
        const od = Math.max(1, Math.round(d * open));
        const c = d >= 4 ? bf.accent : bf.wing;
        put(bx - 1 - od, by + dy, c);
        put(bx + 2 + od, by + dy, c);
      }
    }
    // Body (2px wide) + antenna tips
    for (let y = -3; y <= 2; y++) {
      put(bx, by + y, bf.body);
      put(bx + 1, by + y, bf.body);
    }
    put(bx - 1, by - 4, bf.body);
    put(bx + 2, by - 4, bf.body);

    // 1px white outline = every non-colored 4-neighbor of a colored cell
    ctx.fillStyle = '#ffffff';
    for (const k of cells.keys()) {
      const [x, y] = k.split(',').map(Number);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!cells.has(`${x + dx},${y + dy}`)) {
          ctx.fillRect(x + dx, y + dy, 1, 1);
        }
      }
    }
    for (const [k, c] of cells) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  update(dt = 0.016) {
    this.time += dt;
    this.updateButterfly(dt);

    const windAngle = 0.8;
    const windSpeed = this.time * 2.0;
    // Normalize physics across 60Hz monitors and 120Hz iPhone ProMotion screens
    const timeStep = Math.min(2.0, dt * 60);

    for (const b of this.blades) {
      const wave = Math.sin(windSpeed + (b.rootX + b.rootY) * 0.02 + b.phase) * b.swayAmp;
      const targetTipX = b.restX + Math.cos(windAngle) * wave;
      const targetTipY = b.restY + Math.sin(windAngle) * wave;

      const damp = Math.pow(b.damping, timeStep);
      const stiff = b.stiffness * timeStep;

      const fx = (targetTipX - b.tipX) * stiff;
      const fy = (targetTipY - b.tipY) * stiff;

      b.vx += fx;
      b.vy += fy;
      b.vx *= damp;
      b.vy *= damp;

      b.tipX += b.vx * timeStep;
      b.tipY += b.vy * timeStep;

      const maxBend = b.length * 1.8;
      const curBend = Math.hypot(b.tipX, b.tipY);
      if (curBend > maxBend) {
        b.tipX = (b.tipX / curBend) * maxBend;
        b.tipY = (b.tipY / curBend) * maxBend;
      }
    }

    for (const cl of this.clovers) {
      cl.rotation += cl.vr;
      cl.vr *= 0.92;
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      if (sp.isEssence) {
        sp.y += sp.vy;
        sp.x += sp.vx + Math.sin(this.time * 8 + sp.y * 0.1) * 0.25;
      } else {
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vx *= 0.94;
        sp.vy *= 0.94;
      }
      sp.life -= sp.decay;
      if (sp.life <= 0) {
        this.sparkles.splice(i, 1);
      }
    }
  }

  render() {
    // 1. Soil Base
    if (this.baseTexture) {
      this.ctx.drawImage(this.baseTexture, 0, 0);
    }

    // 2. Ribbed Agro-Tray Rim & 3D Front Facade (drawn under foliage)
    this.drawRibbedAgroTray();

    // 3. Dense Microgreen Canopy (leaves spilling over tray edge)
    this.drawMicrogreenCanopy();

    // 4. Cheerful Flowers & Clovers
    this.drawClovers();

    // 5. Morning Dew Sparkles
    this.drawDewSparkles();

    // 5.5 Dark container corner caps — cover foliage leaking under the frame
    this.drawCornerCaps();

    // 6. Wandering Butterfly Visitor (topmost — flies above the lawn)
    this.drawButterfly();
  }

  // Stepped dark wedges on the two bottom corners — looks like the container
  // wall/frame edge so no greenery pokes out from under the rim at the corners
  drawCornerCaps() {
    const ctx = this.ctx;
    const cols = this.getThemeColors();
    const cap = [18, 16, 14, 12, 10, 8, 6, 5, 4, 3, 2, 1];
    ctx.fillStyle = cols.facadeDark;
    for (let y = 0; y < cap.length; y++) {
      const w = cap[y];
      ctx.fillRect(0, this.height - 1 - y, w, 1);
      ctx.fillRect(this.width - w, this.height - 1 - y, w, 1);
    }
  }

  // Ribbed Agro-Tray & Beveled Container Rim
  drawRibbedAgroTray() {
    const ctx = this.ctx;
    const ty = this.trayTop;
    const by = this.trayBottom;
    const cols = this.getThemeColors();
    const rw = 8;

    // Outer tray bevel rims (drawn only along outer edges, leaving lush green soil clean!)
    ctx.fillStyle = cols.trayRim;
    ctx.fillRect(0, ty, this.width, rw);
    ctx.fillRect(0, ty, rw, by - ty);
    ctx.fillRect(this.width - rw, ty, rw, by - ty);
    ctx.fillRect(0, by - rw, this.width, rw);

    // Plastic gloss highlight lines
    ctx.fillStyle = cols.trayHi;
    ctx.fillRect(1, ty + 1, this.width - 2, 1);
    ctx.fillRect(1, ty + 1, 1, by - ty - 2);

    // Rounded outer corners: stepped pixel arc. Top corners expose the soil
    // bed; bottom corners must stay dark plastic (facade), never soil.
    if (this.baseTexture) {
      const arc = [7, 4, 2, 1, 1];
      for (let y = 0; y < arc.length; y++) {
        const w = arc[y];
        ctx.drawImage(this.baseTexture, 0, ty + y, w, 1, 0, ty + y, w, 1);
        ctx.drawImage(this.baseTexture, this.width - w, ty + y, w, 1, this.width - w, ty + y, w, 1);
      }
      ctx.fillStyle = cols.facadeDark;
      for (let y = 0; y < arc.length; y++) {
        const w = arc[y];
        ctx.fillRect(0, by - 1 - y, w, 1);
        ctx.fillRect(this.width - w, by - 1 - y, w, 1);
      }
    }

    // 2. 3D Tilted Front Facade of the Grow Tray (с вертикальными ребрами жесткости)
    const facadeH = this.height - by; // ~26px

    ctx.fillStyle = cols.facadeDark;
    ctx.fillRect(0, by, this.width, facadeH);

    ctx.fillStyle = cols.facadePlank;
    ctx.fillRect(0, by + 2, this.width, facadeH - 4);

    // Vertical agro-ribs spaced across front container (бороздки пластикового лотка)
    for (let rx = 10; rx < this.width - 10; rx += 7) {
      ctx.fillStyle = cols.trayRib;
      ctx.fillRect(rx, by + 2, 2, facadeH - 4);
      ctx.fillStyle = cols.trayHi;
      ctx.fillRect(rx + 2, by + 2, 1, facadeH - 4);
    }

    // Bottom cast shadow on tabletop
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(0, this.height - 3, this.width, 3);
  }

  // Draw authentic microgreens matching user reference photos with Day/Sunset/Night lighting
  drawMicrogreenCanopy() {
    const ctx = this.ctx;

    // Foliage lighting palettes per plant type & time of day [Stem, LeafDark, LeafMain, LeafHighlight]
    const microgreenLighting = {
      sunflower: {
        day:    { stem: '#82b84e', dark: '#3a7a28', main: '#52b23e', hi: '#8ae05a' },
        night:  { stem: '#1e4a3c', dark: '#0e241a', main: '#174030', hi: '#2a6e50' }
      },
      broccoli: {
        day:    { stem: '#8cc26a', dark: '#2a642e', main: '#3c9648', hi: '#62cc6a' },
        night:  { stem: '#174336', dark: '#0a1e18', main: '#123429', hi: '#1e5a44' }
      },
      radish: {
        day:    { stem: '#e02878', dark: '#5e1c4a', main: '#8c266a', hi: '#ff4fa0' },
        night:  { stem: '#4c123a', dark: '#1a0a1c', main: '#2c1230', hi: '#542058' }
      },
      alfalfa: {
        day:    { stem: '#96d474', dark: '#2e6e2c', main: '#4cae44', hi: '#7ee26e' },
        night:  { stem: '#1c4638', dark: '#0c2016', main: '#143828', hi: '#286648' }
      },
      wheat: {
        day:    { stem: '#8c622a', dark: '#6e4c1e', main: '#c28834', hi: '#fbf236' },
        night:  { stem: '#242c1c', dark: '#141a10', main: '#2e3a20', hi: '#4c5c34' }
      },
      wheatgrass: {
        day:    { stem: '#3d9451', dark: '#265c32', main: '#4fa35c', hi: '#99e550' },
        night:  { stem: '#1e3c2c', dark: '#0e1e16', main: '#183022', hi: '#2c5840' }
      }
    };

    // Sunset = golden hour amber rim glow
    for (const s of Object.values(microgreenLighting)) {
      s.sunset = { ...s.day, hi: '#f8a83e', stem: s.day.stem };
    }

    const skinSet = microgreenLighting[this.traySkin] || microgreenLighting.wheatgrass;
    const p = skinSet[this.theme] || skinSet.day;

    // Juicy green microgreens growing over and past the tray rim
    for (const b of this.blades) {
      const rx = Math.floor(b.rootX);
      const ry = Math.floor(b.rootY);
      const tx = Math.floor(b.rootX + b.tipX);
      const ty = Math.floor(b.rootY + b.tipY);
      const mx = Math.floor(b.rootX + b.tipX * 0.55);
      const my = Math.floor(b.rootY + b.tipY * 0.55);

      // 1. Juicy plant stem
      ctx.fillStyle = b.isGold ? '#a07230' : p.stem;
      ctx.fillRect(rx, ry, 1, 2);
      ctx.fillRect(mx, my, 1, 2);

      // 2. Leaves / Cotyledons based on real microgreen botany
      if (this.traySkin === 'sunflower') {
        // Paired broad succulent cotyledon leaves (Photos 1)
        ctx.fillStyle = b.isGold ? '#c28834' : p.dark;
        ctx.fillRect(tx - 3, ty - 1, 7, 3);

        ctx.fillStyle = b.isGold ? '#fbf236' : p.main;
        ctx.fillRect(tx - 2, ty - 2, 5, 4);

        ctx.fillStyle = b.isGold ? '#ffffff' : p.hi;
        ctx.fillRect(tx - 1, ty - 1, 3, 2);

        // Black sunflower seed hull clinging to leaf tip (as in Photo 1!)
        if (b.hasSeedHull) {
          ctx.fillStyle = '#111114';
          ctx.fillRect(tx + 1, ty - 3, 2, 2);
          ctx.fillStyle = '#6a6a74';
          ctx.fillRect(tx + 1, ty - 3, 1, 1);
        }
      } else if (this.traySkin === 'broccoli') {
        // Notched heart/butterfly cotyledon twin leaves (Photo 5)
        ctx.fillStyle = b.isGold ? '#c28834' : p.dark;
        ctx.fillRect(tx - 2, ty - 1, 5, 3);

        ctx.fillStyle = b.isGold ? '#fbf236' : p.main;
        ctx.fillRect(tx - 2, ty - 2, 2, 2);
        ctx.fillRect(tx + 1, ty - 2, 2, 2);

        ctx.fillStyle = b.isGold ? '#ffffff' : p.hi;
        ctx.fillRect(tx - 1, ty - 1, 3, 1);
      } else if (this.traySkin === 'radish') {
        // Beetroot-magenta stem + purple-wine heart leaves (Photo 3)
        ctx.fillStyle = b.isGold ? '#c28834' : p.dark;
        ctx.fillRect(tx - 2, ty - 1, 5, 3);

        ctx.fillStyle = b.isGold ? '#fbf236' : p.main;
        ctx.fillRect(tx - 2, ty - 2, 2, 2);
        ctx.fillRect(tx + 1, ty - 2, 2, 2);

        ctx.fillStyle = b.isGold ? '#ffffff' : p.hi;
        ctx.fillRect(tx, ty - 1, 1, 1);
      } else if (this.traySkin === 'alfalfa') {
        // Airy fluffy rounded 2-lobed clover-like leaves (Photo 2)
        ctx.fillStyle = b.isGold ? '#c28834' : p.dark;
        ctx.fillRect(tx - 1, ty - 1, 4, 2);

        ctx.fillStyle = b.isGold ? '#fbf236' : p.main;
        ctx.fillRect(tx - 1, ty - 2, 3, 3);

        ctx.fillStyle = b.isGold ? '#ffffff' : p.hi;
        ctx.fillRect(tx, ty - 1, 1, 1);
      } else if (this.traySkin === 'wheat') {
        // Golden grain head
        ctx.fillStyle = p.dark;
        ctx.fillRect(tx - 1, ty - 2, 2, 3);
        ctx.fillStyle = p.main;
        ctx.fillRect(tx, ty - 3, 1, 2);
        ctx.fillStyle = p.hi;
        ctx.fillRect(tx, ty - 4, 1, 1);
      } else {
        // Wheatgrass (Photo 4): dense vertical needle blades
        ctx.fillStyle = b.isGold ? '#8a6f30' : p.dark;
        ctx.fillRect(rx - 1, ry - 1, 2, 2);

        ctx.fillStyle = b.isGold ? '#e4a024' : p.main;
        ctx.fillRect(mx - 1, my - 1, 2, 2);

        ctx.fillStyle = b.isGold ? '#fbf236' : p.hi;
        ctx.fillRect(tx - 1, ty - 1, 2, 2);
      }

      // Morning Dew drop
      if (b.hasDew) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(tx + 1, ty - 1, 1, 1);
      }
    }

    // Pôr-do-sol: luz dourada caindo — dither âmbar esparso sobre o topo do dossel
    if (this.theme === 'sunset') {
      ctx.fillStyle = 'rgba(248, 168, 62, 0.28)';
      const litTop = this.trayTop;
      const litH = (this.trayBottom - this.trayTop) * 0.45;
      for (let y = litTop; y < litTop + litH; y += 3) {
        for (let x = (y % 6 === 0 ? 0 : 3); x < this.width; x += 6) {
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  // Cheerful meadow flowers & clovers scattered through microgreens
  drawClovers() {
    const ctx = this.ctx;

    for (const cl of this.clovers) {
      const cx = Math.floor(cl.x);
      const cy = Math.floor(cl.y);
      const leafCount = cl.isFourLeaf ? 4 : 3;

      ctx.fillStyle = cl.isFourLeaf ? '#99e550' : '#4fa35c';
      for (let i = 0; i < leafCount; i++) {
        const ang = cl.rotation + (i / leafCount) * Math.PI * 2;
        const lx = cx + Math.cos(ang) * (4 * cl.scale);
        const ly = cy + Math.sin(ang) * (4 * cl.scale);
        ctx.fillRect(Math.floor(lx - 1.5), Math.floor(ly - 1.5), Math.round(3 * cl.scale), Math.round(3 * cl.scale));
      }

      ctx.fillStyle = cl.isFourLeaf ? '#fbf236' : '#2c6e3b';
      ctx.fillRect(cx - 1, cy - 1, 2, 2);
    }
  }

  drawDewSparkles() {
    const ctx = this.ctx;

    for (const d of this.dewDrops) {
      const alpha = 0.3 + Math.sin(this.time * 2.2 + d.twinkle) * 0.4;
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.05, alpha)})`;
      ctx.fillRect(Math.floor(d.x), Math.floor(d.y), 1, 1);
    }

    for (const sp of this.sparkles) {
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = Math.max(0.1, sp.life);
      ctx.fillRect(Math.floor(sp.x), Math.floor(sp.y), sp.size, sp.size);
    }
    ctx.globalAlpha = 1.0;
  }

  setTheme(theme) {
    this.theme = theme;
    this.buildBaseTexture();
  }
}

window.PixelGrassField = PixelWheatgrassTray;
