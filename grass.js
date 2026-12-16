// Top-Down Multi-Skin Microgreen Tray Simulation
// Features: 6 distinct Tray & Plant Skins, 3D tilted bottom planter box, Top grass tips touching HUD
class PixelWheatgrassTray {
  constructor(canvas, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audio = audio;

    this.width = canvas.width;
    this.height = canvas.height;

    // Top interface boundary (трава доходит вплотную к интерфейсу)
    this.trayTop = 26;
    // Bottom boundary of lawn (оставляет место для 3D скошенного фасада и дна горшка)
    this.trayBottom = 294;

    this.time = 0;
    this.theme = 'day';
    this.touchCount = 0;

    // Active Tray Skin: 'wheatgrass', 'sunflower', 'wheat', 'broccoli', 'alfalfa', 'radish'
    this.traySkin = 'wheatgrass';
    this.isLocked = false;
    this.onLockedTouch = null;

    // Upgrades multipliers
    this.pointMultiplier = 1.0;
    this.hasGoldenSprouts = false;
    this.luckyCloverLevel = 0;

    // Grass & Elements
    this.blades = [];
    this.clovers = [];
    this.dewDrops = [];
    this.sparkles = [];

    // Pre-rendered static grass carpet texture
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

  // Set tray skin and rebuild visuals
  setTraySkin(skinId) {
    this.traySkin = skinId;
    this.buildBaseTexture();
    this.generateWheatgrassLawn();
    this.generateClovers();
  }

  getThemeColors() {
    // Skin specific palettes [baseSoil, ditherColors, blotchColors, rimDark, rimMid, rimHi, facadeDark, facadePlank]
    const skinPalettes = {
      wheatgrass: {
        day: { base: '#2c6e3b', dither: ['#265c32', '#2f7a41', '#388b48'], blotch: ['#2a6937', '#439b53'], rimDark: '#1f130a', rimMid: '#3a2214', rimHi: '#54321e', facadeDark: '#140c06', facadePlank: '#2c1a0f' },
        sunset: { base: '#3d2b38', dither: ['#45283c', '#4a3038', '#553a40'], blotch: ['#523a41', '#624546'], rimDark: '#221520', rimMid: '#3c2538', rimHi: '#563550', facadeDark: '#160d15', facadePlank: '#2a1a27' },
        night: { base: '#0f2015', dither: ['#0c1a11', '#122418', '#162a1e'], blotch: ['#14231b', '#1c3428'], rimDark: '#0e1410', rimMid: '#18241c', rimHi: '#24362a', facadeDark: '#080d0a', facadePlank: '#121c16' }
      },
      sunflower: {
        day: { base: '#347c34', dither: ['#3e8c3b', '#4fa345', '#62ba4a'], blotch: ['#3e823b', '#5cb24d'], rimDark: '#2c1e14', rimMid: '#5c3e24', rimHi: '#805632', facadeDark: '#1e140d', facadePlank: '#422c1a' },
        sunset: { base: '#42302e', dither: ['#523c34', '#664a3c', '#7c5844'], blotch: ['#5c4238', '#8a624a'], rimDark: '#281a1a', rimMid: '#4d302c', rimHi: '#6e463f', facadeDark: '#1a1111', facadePlank: '#38221f' },
        night: { base: '#122418', dither: ['#102015', '#162b1d', '#1e3826'], blotch: ['#172e20', '#22402b'], rimDark: '#121a14', rimMid: '#1e2e22', rimHi: '#2a4231', facadeDark: '#0b110c', facadePlank: '#162219' }
      },
      wheat: {
        day: { base: '#7c5828', dither: ['#6a4a22', '#8a642e', '#9e7434'], blotch: ['#8c622a', '#b0823b'], rimDark: '#3a1810', rimMid: '#6e2e1c', rimHi: '#9c4428', facadeDark: '#240f0a', facadePlank: '#522215' },
        sunset: { base: '#5c3a26', dither: ['#6e462d', '#825334', '#9a633c'], blotch: ['#784c30', '#a86d42'], rimDark: '#301412', rimMid: '#5a2420', rimHi: '#82352f', facadeDark: '#1e0c0b', facadePlank: '#421a17' },
        night: { base: '#1e1a14', dither: ['#1a1611', '#241f18', '#302a20'], blotch: ['#28221a', '#3c3428'], rimDark: '#12100e', rimMid: '#1e1b17', rimHi: '#2e2822', facadeDark: '#0a0908', facadePlank: '#161411' }
      },
      broccoli: {
        day: { base: '#1b4d2c', dither: ['#174226', '#225e36', '#2b7342'], blotch: ['#1e522f', '#32824b'], rimDark: '#384244', rimMid: '#6a787a', rimHi: '#a4b2b4', facadeDark: '#22282a', facadePlank: '#4e5a5c' },
        sunset: { base: '#2b3638', dither: ['#263032', '#344143', '#405052'], blotch: ['#2e3a3c', '#4a5c5e'], rimDark: '#2c3234', rimMid: '#4e585a', rimHi: '#7c888a', facadeDark: '#1c2022', facadePlank: '#3a4244' },
        night: { base: '#0e2417', dither: ['#0b1c12', '#122c1c', '#183824'], blotch: ['#112618', '#1a3e28'], rimDark: '#14181a', rimMid: '#22282a', rimHi: '#364042', facadeDark: '#0c0e10', facadePlank: '#181e20' }
      },
      alfalfa: {
        day: { base: '#387842', dither: ['#2e6637', '#448c4f', '#54a661'], blotch: ['#3a8044', '#5cb26a'], rimDark: '#362a14', rimMid: '#6e5828', rimHi: '#9c803c', facadeDark: '#241c0e', facadePlank: '#4e3e1c' },
        sunset: { base: '#423a2a', dither: ['#4e4432', '#5e523c', '#726448'], blotch: ['#564a36', '#7e6e4f'], rimDark: '#2a2216', rimMid: '#4e402a', rimHi: '#725e3e', facadeDark: '#1a150e', facadePlank: '#362c1d' },
        night: { base: '#142618', dither: ['#102014', '#182e1d', '#203a25'], blotch: ['#162a1a', '#24422a'], rimDark: '#161410', rimMid: '#221f18', rimHi: '#322e24', facadeDark: '#0e0d0a', facadePlank: '#181612' }
      },
      radish: {
        day: { base: '#3d1e32', dither: ['#4a243d', '#5a2a4a', '#6c3258'], blotch: ['#522744', '#783662'], rimDark: '#111114', rimMid: '#24242c', rimHi: '#3c3c48', facadeDark: '#0a0a0c', facadePlank: '#1a1a20' },
        sunset: { base: '#482038', dither: ['#542442', '#642a4e', '#78325e'], blotch: ['#5e264a', '#843668'], rimDark: '#141216', rimMid: '#2a242c', rimHi: '#423a46', facadeDark: '#0c0a0e', facadePlank: '#1e1a20' },
        night: { base: '#1e101a', dither: ['#180c14', '#24121f', '#30182a'], blotch: ['#20101a', '#381c31'], rimDark: '#0c0c0e', rimMid: '#16161a', rimHi: '#24242a', facadeDark: '#080809', facadePlank: '#101012' }
      }
    };

    const s = skinPalettes[this.traySkin] || skinPalettes.wheatgrass;
    const p = s[this.theme] || s.day;

    return {
      headerBg: '#081722',
      headerBorder: '#122c40',
      ...p
    };
  }

  // Pre-render static base: Top dark blue UI area + Pot soil carpet
  buildBaseTexture() {
    const t = document.createElement('canvas');
    t.width = this.width;
    t.height = this.height;
    const c = t.getContext('2d');
    const cols = this.getThemeColors();

    // 1. Top dark blue interface background (чистый фон под кнопки и цитату)
    c.fillStyle = cols.headerBg;
    c.fillRect(0, 0, this.width, this.trayTop);

    c.fillStyle = '#06121c';
    for (let y = 2; y < this.trayTop - 2; y += 4) {
      for (let x = (y % 8 === 0 ? 0 : 2); x < this.width; x += 4) {
        c.fillRect(x, y, 2, 2);
      }
    }

    // Divider line under interface
    c.fillStyle = cols.headerBorder;
    c.fillRect(0, this.trayTop - 2, this.width, 2);

    // 2. Pot Soil Carpet
    c.fillStyle = cols.base;
    c.fillRect(0, this.trayTop, this.width, this.trayBottom - this.trayTop);

    for (let y = this.trayTop; y < this.trayBottom; y += 2) {
      for (let x = 0; x < this.width; x += 2) {
        if (Math.random() < 0.55) {
          c.fillStyle = cols.dither[Math.floor(Math.random() * cols.dither.length)];
          c.fillRect(x, y, 2, 2);
        }
      }
    }

    for (let i = 0; i < 45; i++) {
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

  generateWheatgrassLawn() {
    this.blades = [];
    this.spatialGrid = Array.from({ length: this.gridCols * this.gridRows }, () => []);

    const count = 920;
    const rimW = 12;
    const lawnH = this.trayBottom - this.trayTop;

    for (let i = 0; i < count; i++) {
      const rootX = Math.random() * (this.width + 4) - 2;
      const rootY = this.trayTop + Math.random() * (lawnH + 4) - 2;

      let baseAngle = Math.random() * Math.PI * 2;
      // Edge blades tilt outward over the tray rim
      if (rootX < rimW + 8) baseAngle = Math.PI + (Math.random() - 0.5) * 1.2;
      else if (rootX > this.width - rimW - 8) baseAngle = (Math.random() - 0.5) * 1.2;
      else if (rootY < this.trayTop + rimW + 8) baseAngle = -Math.PI / 2 + (Math.random() - 0.5) * 1.2;
      else if (rootY > this.trayBottom - rimW - 8) baseAngle = Math.PI / 2 + (Math.random() - 0.5) * 1.2;

      const baseLen = 8 + Math.random() * 9;
      const stiffness = 0.055 + Math.random() * 0.03;
      const damping = 0.86 + Math.random() * 0.04;
      const isGold = this.hasGoldenSprouts && Math.random() < 0.08;

      const blade = {
        id: i,
        rootX,
        rootY,
        length: baseLen,
        restX: Math.cos(baseAngle) * (baseLen * 0.48),
        restY: Math.sin(baseAngle) * (baseLen * 0.48),
        tipX: Math.cos(baseAngle) * (baseLen * 0.48),
        tipY: Math.sin(baseAngle) * (baseLen * 0.48),
        vx: 0,
        vy: 0,
        stiffness,
        damping,
        phase: Math.random() * Math.PI * 2,
        swayAmp: 1.1 + Math.random() * 1.1,
        colorTier: Math.floor(Math.random() * 4),
        isGold,
        hasDew: Math.random() < 0.14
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
        isFourLeaf: Math.random() < (0.2 + this.luckyCloverLevel * 0.15),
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

  interactAt(touchX, touchY, vx, vy, isTouch = false) {
    if (touchY < this.trayTop - 2 || touchY > this.trayBottom + 8) return;

    if (this.isLocked) {
      if (this.onLockedTouch) this.onLockedTouch();
      return;
    }

    const speed = Math.hypot(vx, vy);
    if (speed < 0.4) return;

    const radius = 28;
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
            const factor = (1 - dist / radius);

            const pushAwayX = (dx / dist) * (speed * 0.35 + 2.0);
            const pushAwayY = (dy / dist) * (speed * 0.35 + 2.0);
            const swipeX = vx * 0.3;
            const swipeY = vy * 0.3;

            b.vx += (pushAwayX + swipeX) * factor;
            b.vy += (pushAwayY + swipeY) * factor;

            touchedCount++;
            earnedPoints += (b.isGold ? 6 : 1) * this.pointMultiplier;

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
          earnedPoints += 20 * this.pointMultiplier;
          this.spawnSparkle(cl.x, cl.y, 0, -1, '#fbf236');
        }
      }
    }

    if (touchedCount > 0) {
      this.touchCount += Math.round(earnedPoints);
      const intensity = Math.min(1.5, (touchedCount / 22) * (speed / 5));
      this.audio.triggerRustle(intensity, speed, isTouch);
    }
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

  update(dt = 0.016) {
    this.time += dt;

    const windAngle = 0.8;
    const windSpeed = this.time * 2.0;

    for (const b of this.blades) {
      const wave = Math.sin(windSpeed + (b.rootX + b.rootY) * 0.02 + b.phase) * b.swayAmp;
      const targetTipX = b.restX + Math.cos(windAngle) * wave;
      const targetTipY = b.restY + Math.sin(windAngle) * wave;

      const fx = (targetTipX - b.tipX) * b.stiffness;
      const fy = (targetTipY - b.tipY) * b.stiffness;

      b.vx += fx;
      b.vy += fy;
      b.vx *= b.damping;
      b.vy *= b.damping;

      b.tipX += b.vx;
      b.tipY += b.vy;

      const maxBend = b.length * 1.7;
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
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vx *= 0.94;
      sp.vy *= 0.94;
      sp.life -= sp.decay;
      if (sp.life <= 0) {
        this.sparkles.splice(i, 1);
      }
    }
  }

  render() {
    // 1. Pre-rendered Base: Dark blue UI header + Soil carpet
    if (this.baseTexture) {
      this.ctx.drawImage(this.baseTexture, 0, 0);
    }

    // 2. Wide Wooden/Ceramic Tray Rim around the pot
    this.drawTrayRim();

    // 3. 3D Tilted Planter Box Facade & Base (дно и скошенный фасад горшка)
    this.drawTiltedPlanterBase();

    // 4. Grass / Microgreen blades drawn ON TOP of the rim (spilling over the border)
    this.drawSproutBlades();

    // 5. Clovers and dew sparkles
    this.drawClovers();
    this.drawDewSparkles();
  }

  // Wooden / Ceramic rim surrounding the lawn
  drawTrayRim() {
    const ctx = this.ctx;
    const rw = 12;
    const ty = this.trayTop;
    const by = this.trayBottom;
    const th = by - ty;
    const cols = this.getThemeColors();

    // Top rim (grass tips reach up to it)
    ctx.fillStyle = cols.rimDark;
    ctx.fillRect(0, ty, this.width, rw);
    ctx.fillRect(0, ty, rw, th);
    ctx.fillRect(this.width - rw, ty, rw, th);

    // Warm mid rim grain
    ctx.fillStyle = cols.rimMid;
    ctx.fillRect(2, ty + 2, this.width - 4, rw - 4);
    ctx.fillRect(2, ty + 2, rw - 4, th - 4);
    ctx.fillRect(this.width - rw + 2, ty + 2, rw - 4, th - 4);

    // Edge highlight
    ctx.fillStyle = cols.rimHi;
    ctx.fillRect(3, ty + 3, this.width - 6, 2);
    ctx.fillRect(3, ty + 3, 2, th - 6);

    // Inner rim drop shadow onto the soil
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(rw, ty + rw, this.width - rw * 2, 3);
    ctx.fillRect(rw, ty + rw, 3, th - rw);
  }

  // 3D Tilted Planter Box Facade & Base (Дно и передняя грань горшка, дающая эффект наклона)
  drawTiltedPlanterBase() {
    const ctx = this.ctx;
    const by = this.trayBottom;
    const cols = this.getThemeColors();
    const rw = 12;

    // Bottom front rim
    ctx.fillStyle = cols.rimDark;
    ctx.fillRect(0, by - rw, this.width, rw);
    ctx.fillStyle = cols.rimMid;
    ctx.fillRect(2, by - rw + 2, this.width - 4, rw - 4);
    ctx.fillStyle = cols.rimHi;
    ctx.fillRect(3, by - rw + 3, this.width - 6, 2);

    // Tilted front facade face of the planter box (передняя грань горшка)
    const facadeH = this.height - by; // ~26px

    // Deep shadow right underneath the protruding rim
    ctx.fillStyle = cols.facadeDark;
    ctx.fillRect(0, by, this.width, facadeH);

    // Horizontal wooden plank / ceramic texture on front face
    ctx.fillStyle = cols.facadePlank;
    ctx.fillRect(2, by + 3, this.width - 4, Math.floor(facadeH * 0.45));
    ctx.fillRect(2, by + Math.floor(facadeH * 0.55), this.width - 4, Math.floor(facadeH * 0.35));

    // Plank seam / groove
    ctx.fillStyle = '#080503';
    ctx.fillRect(0, by + Math.floor(facadeH * 0.5), this.width, 2);

    // Corner brackets / rivets for planter box
    ctx.fillStyle = '#1c1c24';
    ctx.fillRect(4, by + 4, 3, 3);
    ctx.fillRect(this.width - 7, by + 4, 3, 3);
    ctx.fillStyle = '#6a6a78';
    ctx.fillRect(5, by + 5, 1, 1);
    ctx.fillRect(this.width - 6, by + 5, 1, 1);

    // Bottom cast shadow on table
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, this.height - 3, this.width, 3);
  }

  // Draw chunky 2px pixel blades tailored per Tray Skin
  drawSproutBlades() {
    const ctx = this.ctx;

    // Color ramps per skin [Root, Mid, Tip, Leaf]
    const skinSproutPalettes = {
      wheatgrass: [
        ['#1f4f29', '#37946e', '#6abe30'],
        ['#265c32', '#4fa35c', '#7ecb38'],
        ['#2c6e3b', '#55a95f', '#99e550'],
        ['#337c41', '#5cb25f', '#b8f06a']
      ],
      sunflower: [
        ['#2b5c28', '#4b9e42', '#80d64f', '#fbf236'],
        ['#336e30', '#5cb24d', '#99e550', '#fbf236'],
        ['#3b8038', '#6dc458', '#b2f060', '#ffffff'],
        ['#439440', '#7fd663', '#cbfa78', '#ffffff']
      ],
      wheat: [
        ['#523a1a', '#8c622a', '#d9a066', '#fbf236'],
        ['#60441e', '#a07230', '#df7126', '#fbf236'],
        ['#6e4e22', '#b48236', '#eeb678', '#ffffff'],
        ['#7c5826', '#c8923c', '#fbf236', '#ffffff']
      ],
      broccoli: [
        ['#123820', '#1f5230', '#2d7a46', '#37946e'],
        ['#164426', '#25623a', '#348e52', '#43ab64'],
        ['#1a502c', '#2b7244', '#3ba25e', '#4fc474'],
        ['#1e5c32', '#31824e', '#42b66a', '#5fdd84']
      ],
      alfalfa: [
        ['#224d26', '#3d8244', '#6abe30', '#99e550'],
        ['#285c2c', '#489650', '#7ecb38', '#b8f06a'],
        ['#2e6b32', '#53aa5c', '#92d840', '#cbfa78'],
        ['#347a38', '#5ebe68', '#a6e548', '#dcfc88']
      ],
      radish: [
        ['#2e1424', '#5e1e4a', '#ac3232', '#d77bba'],
        ['#38182c', '#72245a', '#c2384c', '#e48ec8'],
        ['#421c34', '#862a6a', '#d94266', '#f2a2d6'],
        ['#4c203c', '#9a307a', '#f04c80', '#ffffff']
      ]
    };

    const curPal = skinSproutPalettes[this.traySkin] || skinSproutPalettes.wheatgrass;

    for (const b of this.blades) {
      let pal = curPal[b.colorTier];
      if (b.isGold) {
        pal = ['#8a6f30', '#e4a024', '#fbf236', '#ffffff'];
      }

      const rx = Math.floor(b.rootX);
      const ry = Math.floor(b.rootY);
      const tx = Math.floor(b.rootX + b.tipX);
      const ty = Math.floor(b.rootY + b.tipY);
      const mx = Math.floor(b.rootX + b.tipX * 0.58);
      const my = Math.floor(b.rootY + b.tipY * 0.58);

      // Root
      ctx.fillStyle = pal[0];
      ctx.fillRect(rx - 1, ry - 1, 2, 2);

      // Mid stem
      ctx.fillStyle = pal[1];
      ctx.fillRect(mx - 1, my - 1, 2, 2);

      // Tip / Leaves based on plant skin type
      if (this.traySkin === 'sunflower') {
        // Paired round cotyledon microgreen leaves at tip
        ctx.fillStyle = pal[2];
        ctx.fillRect(tx - 2, ty - 1, 2, 2);
        ctx.fillRect(tx + 1, ty - 1, 2, 2);
        ctx.fillStyle = pal[3];
        ctx.fillRect(tx - 1, ty - 2, 3, 2);
      } else if (this.traySkin === 'broccoli') {
        // Curly cluster at tip
        ctx.fillStyle = pal[2];
        ctx.fillRect(tx - 1, ty - 1, 3, 2);
        ctx.fillStyle = pal[3];
        ctx.fillRect(tx, ty - 2, 2, 1);
      } else if (this.traySkin === 'radish') {
        // Magenta stem + purple double leaf
        ctx.fillStyle = pal[2];
        ctx.fillRect(tx - 2, ty - 1, 2, 2);
        ctx.fillRect(tx + 1, ty - 1, 2, 2);
        ctx.fillStyle = pal[3];
        ctx.fillRect(tx, ty - 2, 1, 1);
      } else if (this.traySkin === 'wheat') {
        // Golden grain head
        ctx.fillStyle = pal[2];
        ctx.fillRect(tx - 1, ty - 2, 2, 3);
        ctx.fillStyle = pal[3];
        ctx.fillRect(tx, ty - 3, 1, 1);
      } else {
        // Wheatgrass / Alfalfa crisp sharp blade tip
        ctx.fillStyle = pal[2];
        ctx.fillRect(tx - 1, ty - 1, 2, 2);
      }

      if (b.hasDew) {
        ctx.fillStyle = (this.theme === 'night') ? '#5fcde4' : '#ffffff';
        ctx.fillRect(tx + 1, ty - 1, 1, 1);
      }
    }
  }

  drawClovers() {
    const ctx = this.ctx;
    const cols = this.getThemeColors();

    for (const cl of this.clovers) {
      const cx = Math.floor(cl.x);
      const cy = Math.floor(cl.y);
      const leafCount = cl.isFourLeaf ? 4 : 3;

      ctx.fillStyle = cl.isFourLeaf ? '#99e550' : cols.clover;
      for (let i = 0; i < leafCount; i++) {
        const ang = cl.rotation + (i / leafCount) * Math.PI * 2;
        const lx = cx + Math.cos(ang) * (4 * cl.scale);
        const ly = cy + Math.sin(ang) * (4 * cl.scale);
        ctx.fillRect(Math.floor(lx - 1.5), Math.floor(ly - 1.5), Math.round(3 * cl.scale), Math.round(3 * cl.scale));
      }

      ctx.fillStyle = cl.isFourLeaf ? '#fbf236' : cols.cloverCore;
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
