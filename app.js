// Main Controller & Game Loop for Touch Grass (Потрогай Траву)
// Features: Shop, Squeezer Exchange, Upgrades, 3 Metallic Living UI skins, 6 Tray Skins Carousel, Touch Haptics

// Единые пиксельные SVG-иконки (монета и трава одинаковые везде по игре)
const ICO_COIN = '<svg viewBox="0 0 16 16" width="10" height="10" class="coin-ico" style="shape-rendering:crispEdges;vertical-align:-1px"><g fill="#fbf236"><rect x="4" y="2" width="8" height="12"/><rect x="2" y="4" width="12" height="8"/></g><g fill="#8a6f30"><rect x="6" y="5" width="4" height="6"/><rect x="7" y="6" width="2" height="4"/></g></svg>';
const ICO_HERB = '<svg viewBox="0 0 16 16" width="10" height="10" style="shape-rendering:crispEdges;vertical-align:-1px"><g fill="#99e550"><rect x="2" y="8" width="2" height="6"/><rect x="5" y="5" width="2" height="9"/><rect x="8" y="7" width="2" height="7"/><rect x="11" y="9" width="2" height="5"/></g><g fill="#6abe30"><rect x="2" y="13" width="12" height="2"/></g></svg>';

class TouchGrassApp {
  constructor() {
    this.canvas = document.getElementById('grass-canvas');
    this.audio = new PixelAudioManager();
    this.field = new PixelGrassField(this.canvas, this.audio);

    this.pointsEl = document.getElementById('counter-val');
    this.coinsEl = document.getElementById('coins-val');
    this.gemsEl = document.getElementById('gems-val');
    this.zenQuoteEl = document.getElementById('zen-quote');
    this.audioPromptEl = document.getElementById('audio-prompt');
    this.screenFrame = document.getElementById('screen-frame');

    this.isInteracting = false;
    this.lastX = 0;
    this.lastY = 0;
    this.lastTime = performance.now();
    this.lastInteractionTime = performance.now();
    this.lastQuoteShownTime = performance.now() - 15000; // allow first gentle quote after idle
    this.quoteVisible = true;

    // Persistent Economy State
    this.loadState();

    // 6 Tray Skins Catalog
    this.traySkins = [
      {
        id: 'wheatgrass',
        name: 'КЛАССИЧЕСКИЙ ВИТГРАСС',
        desc: 'Сочные ростки пшеницы в темном дубовом подносе',
        cost: 0,
        unlocked: true
      },
      {
        id: 'sunflower',
        name: 'МИКРОЗЕЛЕНЬ ПОДСОЛНУХА',
        desc: 'Широкие круглые семядольные листики в ольховом подносе',
        cost: 150,
        unlocked: this.unlockedTraySkins.sunflower || false
      },
      {
        id: 'wheat',
        name: 'СОЗРЕВШАЯ ПШЕНИЦА',
        desc: 'Золотисто-янтарные колосья в терракотовом лотке',
        cost: 400,
        unlocked: this.unlockedTraySkins.wheat || false
      },
      {
        id: 'broccoli',
        name: 'МИКРОЗЕЛЕНЬ БРОККОЛИ',
        desc: 'Изумрудные кудрявые розетки в белом керамическом лотке',
        cost: 900,
        unlocked: this.unlockedTraySkins.broccoli || false
      },
      {
        id: 'alfalfa',
        name: 'НЕЖНАЯ ЛЮЦЕРНА',
        desc: 'Тонкие переплетенные спиралевидные побеги в бамбуке',
        cost: 1600,
        unlocked: this.unlockedTraySkins.alfalfa || false
      },
      {
        id: 'radish',
        name: 'ФИОЛЕТОВЫЙ РЕДИС',
        desc: 'Малиновые стебли и пурпурные листья в графитовом лотке',
        cost: 2800,
        unlocked: this.unlockedTraySkins.radish || false
      }
    ];

    this.carouselActive = false;
    this.carouselIndex = this.traySkins.findIndex(s => s.id === this.equippedTraySkin);
    if (this.carouselIndex === -1) this.carouselIndex = 0;

    this.quotes = [
      "Просто потрогай траву. Всё будет хорошо.",
      "Уровень стресса: 0%. Вкус свободы: 100%.",
      "Реальный мир зеленее экрана монитора.",
      "ТРРР-ВШШШ... Свежесть утренней росы.",
      "Никаких дедлайнов. Только ты и витграсс.",
      "Медитируй под шелест упругих стеблей...",
      "Трава мягкая, тёплая и настоящая.",
      "Достижение: ВЫШЕЛ НА УЛИЦУ!"
    ];
    this.quoteIndex = 0;

    this.init();
  }

  // Safe localStorage accessors — WebViews (Telegram) can throw or return
  // corrupted data; a crash here used to leave a black empty screen.
  lsGet(key, fallback = null) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (e) { return fallback; }
  }

  lsGetJSON(key, fallback) {
    try {
      const v = JSON.parse(this.lsGet(key));
      return v || fallback;
    } catch (e) { return fallback; }
  }

  lsSet(key, value) {
    try { localStorage.setItem(key, value); } catch (e) {}
  }

  loadState() {
    this.points = parseInt(this.lsGet('tg_points'), 10) || 0;
    this.coins = parseInt(this.lsGet('tg_coins'), 10) || 0;
    this.gems = parseInt(this.lsGet('tg_gems'), 10) || 0;
    this.field.touchCount = this.points;

    // Upgrades
    this.upgrades = this.lsGetJSON('tg_upgrades', null) || {
      dew: 0,        // +30% points per touch
      breeze: 0,     // passive points/sec
      goldSprout: 0, // chance of x6 golden blades
      luckyClover: 0 // lucky clovers
    };

    // Living Metallic UI Skins
    this.unlockedSkins = this.lsGetJSON('tg_unlocked_skins', null) || {
      emerald: false,
      gold: false,
      aurora: false
    };
    this.equippedSkin = this.lsGet('tg_equipped_skin', 'none');

    // Tray Skins
    this.unlockedTraySkins = this.lsGetJSON('tg_unlocked_tray_skins', null) || {
      wheatgrass: true,
      sunflower: false,
      wheat: false,
      broccoli: false,
      alfalfa: false,
      radish: false
    };
    this.equippedTraySkin = this.lsGet('tg_equipped_tray_skin', 'wheatgrass');

    // Persistent Theme of Day (Day / Sunset / Night)
    this.currentTheme = this.lsGet('tg_theme', 'day');
    this.field.setTheme(this.currentTheme);
    this.audio.setNight(this.currentTheme === 'night');

    this.applySkin(this.equippedSkin);
    this.field.setTraySkin(this.equippedTraySkin, false);
    this.applyUpgradesToField();
  }

  saveState() {
    this.lsSet('tg_points', this.points);
    this.lsSet('tg_coins', this.coins);
    this.lsSet('tg_gems', this.gems);
    this.lsSet('tg_upgrades', JSON.stringify(this.upgrades));
    this.lsSet('tg_unlocked_skins', JSON.stringify(this.unlockedSkins));
    this.lsSet('tg_equipped_skin', this.equippedSkin);
    this.lsSet('tg_unlocked_tray_skins', JSON.stringify(this.unlockedTraySkins));
    this.lsSet('tg_equipped_tray_skin', this.equippedTraySkin);
    this.lsSet('tg_theme', this.currentTheme || 'day');
  }

  applyUpgradesToField() {
    this.field.pointMultiplier = 1.0 + this.upgrades.dew * 0.3;
    this.field.goldSproutLevel = this.upgrades.goldSprout || 0;
    this.field.luckyCloverLevel = this.upgrades.luckyClover || 0;
  }

  applySkin(skinId) {
    this.equippedSkin = skinId;
    this.screenFrame.classList.remove('living-ui-emerald', 'living-ui-gold', 'living-ui-aurora');
    if (skinId !== 'none') {
      this.screenFrame.classList.add(`living-ui-${skinId}`);
    }
    this.saveState();
  }

  equipTraySkin(skinId) {
    this.equippedTraySkin = skinId;
    this.field.setTraySkin(skinId);
    this.saveState();
    this.updateCarouselCard();
  }

  init() {
    // Telegram WebApp bridge for iOS Taptic Engine haptics
    if (window.Telegram?.WebApp) {
      try {
        window.Telegram.WebApp.ready();
        window.Telegram.WebApp.expand();
        // Lock the Mini App so grass swipes can't pull/collapse the screen
        window.Telegram.WebApp.disableVerticalSwipes?.();
      } catch (e) {}
    }

    this.initEvents();
    this.initShop();
    this.initTrayCarousel();
    this.initTimeCarousel();
    this.initSettings();
    this.initNavigation();
    this.initQuotesRotation();
    this.startGameLoop();
    this.updateHUD();
  }

  initEvents() {
    // Unlock Audio Banner
    const unlockApp = () => {
      this.audio.unlock();
      if (this.audioPromptEl) {
        this.audioPromptEl.classList.add('hidden');
      }
    };

    document.getElementById('start-app-btn')?.addEventListener('click', unlockApp);
    this.audioPromptEl?.addEventListener('click', unlockApp);

    // Pixel-art SVG icons
    const PIX = {
      speakerOn: '<svg viewBox="0 0 16 16" width="14" height="14" style="shape-rendering:crispEdges"><g fill="#e8f5e9"><rect x="1" y="6" width="3" height="4"/><rect x="4" y="5" width="2" height="6"/><rect x="6" y="4" width="2" height="8"/><rect x="10" y="5" width="1" height="6"/><rect x="12" y="4" width="1" height="8"/><rect x="14" y="3" width="1" height="10"/></g></svg>',
      speakerOff: '<svg viewBox="0 0 16 16" width="14" height="14" style="shape-rendering:crispEdges"><g fill="#5a6b5e"><rect x="1" y="6" width="3" height="4"/><rect x="4" y="5" width="2" height="6"/><rect x="6" y="4" width="2" height="8"/></g><g fill="#ac3232"><rect x="10" y="4" width="1" height="2"/><rect x="11" y="5" width="1" height="2"/><rect x="12" y="7" width="1" height="2"/><rect x="13" y="9" width="1" height="2"/><rect x="14" y="11" width="1" height="2"/><rect x="14" y="4" width="1" height="2"/><rect x="13" y="5" width="1" height="2"/><rect x="12" y="7" width="1" height="2"/><rect x="11" y="9" width="1" height="2"/><rect x="10" y="11" width="1" height="2"/></g></svg>',
      noteOn: '<svg viewBox="0 0 16 16" width="14" height="14" style="shape-rendering:crispEdges"><g fill="#e8f5e9"><rect x="8" y="3" width="2" height="8"/><rect x="8" y="3" width="5" height="2"/><rect x="5" y="10" width="5" height="3"/></g></svg>',
      noteOff: '<svg viewBox="0 0 16 16" width="14" height="14" style="shape-rendering:crispEdges"><g fill="#5a6b5e"><rect x="8" y="3" width="2" height="8"/><rect x="8" y="3" width="5" height="2"/><rect x="5" y="10" width="5" height="3"/></g><g fill="#ac3232"><rect x="2" y="13" width="2" height="1"/><rect x="4" y="11" width="2" height="1"/><rect x="6" y="9" width="2" height="1"/><rect x="8" y="7" width="2" height="1"/><rect x="10" y="5" width="2" height="1"/><rect x="12" y="3" width="2" height="1"/></g></svg>',
      sun: '<svg viewBox="0 0 16 16" width="14" height="14" style="shape-rendering:crispEdges"><g fill="#fbf236"><rect x="6" y="1" width="4" height="2"/><rect x="6" y="13" width="4" height="2"/><rect x="1" y="6" width="2" height="4"/><rect x="13" y="6" width="2" height="4"/><rect x="3" y="3" width="2" height="2"/><rect x="11" y="3" width="2" height="2"/><rect x="3" y="11" width="2" height="2"/><rect x="11" y="11" width="2" height="2"/><rect x="5" y="5" width="6" height="6"/></g></svg>',
      sunset: '<svg viewBox="0 0 16 16" width="14" height="14" style="shape-rendering:crispEdges"><g fill="#df7126"><rect x="4" y="8" width="8" height="4"/><rect x="6" y="6" width="4" height="2"/><rect x="2" y="5" width="2" height="1"/><rect x="12" y="5" width="2" height="1"/></g><g fill="#fbf236"><rect x="6" y="8" width="4" height="2"/></g><g fill="#cbdbfc"><rect x="1" y="13" width="14" height="1"/></g></svg>',
      moon: '<svg viewBox="0 0 16 16" width="14" height="14" style="shape-rendering:crispEdges"><g fill="#cbdbfc"><rect x="5" y="3" width="4" height="10"/><rect x="3" y="5" width="4" height="6"/><rect x="7" y="5" width="2" height="6"/></g></svg>'
    };

    this.PIX = PIX;
    this.timeIcons = { day: PIX.sun, sunset: PIX.sunset, night: PIX.moon };

    // Coordinates mapping
    const getCanvasCoords = (clientX, clientY) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY
      };
    };

    // Unified Pointer Events input — mouse + multitouch (2-3 fingers at once).
    // Each active pointer keeps its own last position so fingers don't cross trails.
    this.activePointers = new Map();

    const onStart = (pointerId, clientX, clientY, isTouch) => {
      this.audio.unlock();
      this.isInteracting = true;
      this.lastInteractionTime = performance.now();
      // Gently hide zen quote while actively touching grass
      if (this.quoteVisible && !this.toastActive && this.zenQuoteEl) {
        this.zenQuoteEl.style.opacity = '0';
        this.quoteVisible = false;
      }
      const coords = getCanvasCoords(clientX, clientY);

      // 5-tap reset easter egg on the bottom of the tray (дно лотка)
      if (coords.y > this.field.trayBottom - 2) {
        this.handleBottomTrayTap();
      }

      // Pixel butterfly catch: tap it for a coin
      if (this.field.tryCatchButterfly(coords.x, coords.y)) {
        this.coins++;
        this.audio.playGemChime?.();
        this.audio.triggerHapticPulse?.(1.2);
        this.showToast('🦋 +1 МОНЕТА!');
      }

      this.activePointers.set(pointerId, { x: coords.x, y: coords.y });
      this.field.interactAt(coords.x, coords.y, 2, -1, isTouch);
      this.points = this.field.touchCount;
      this.updateHUD();
    };

    const onMove = (pointerId, clientX, clientY, isTouch) => {
      const p = this.activePointers.get(pointerId);
      if (!p) return;
      this.lastInteractionTime = performance.now();
      const coords = getCanvasCoords(clientX, clientY);
      const vx = coords.x - p.x;
      const vy = coords.y - p.y;
      const dist = Math.hypot(vx, vy);

      // Sub-stepping interpolation: eliminates mouse jitter on PC monitors
      // Gives mouse movement the exact same velvety 120Hz ProMotion smoothness as on iPhone 16 Pro!
      const steps = Math.min(6, Math.max(1, Math.ceil(dist / 6)));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const curX = p.x + vx * t;
        const curY = p.y + vy * t;
        this.field.interactAt(curX, curY, vx / steps, vy / steps, isTouch);
      }

      p.x = coords.x;
      p.y = coords.y;
      this.points = this.field.touchCount;
      this.updateHUD();
    };

    const onEnd = (pointerId) => {
      this.activePointers.delete(pointerId);
      if (this.activePointers.size === 0) {
        this.isInteracting = false;
        this.saveState();
      }
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      onStart(e.pointerId, e.clientX, e.clientY, e.pointerType === 'touch');
    });
    window.addEventListener('pointermove', (e) => {
      onMove(e.pointerId, e.clientX, e.clientY, e.pointerType === 'touch');
    });
    window.addEventListener('pointerup', (e) => onEnd(e.pointerId));
    window.addEventListener('pointercancel', (e) => onEnd(e.pointerId));
  }

  // Abre a tela de skins de lote (carrossel)
  openTrayCarousel() {
    this.carouselActive = true;
    this.field.carouselActive = true;
    document.getElementById('tray-carousel')?.classList.remove('hidden');
    const skin = this.traySkins[this.carouselIndex];
    const isUnlocked = this.unlockedTraySkins[skin.id];
    this.field.setTraySkin(skin.id, true);
    this.audio.setSkinAudio(skin.id);
    this.field.isLocked = !isUnlocked;
    this.field.onLockedTouch = () => this.showLockedNotice();
    this.updateCarouselCard();
  }

  closeTrayCarousel() {
    this.carouselActive = false;
    this.field.carouselActive = false;
    document.getElementById('tray-carousel')?.classList.add('hidden');
    this.field.setTraySkin(this.equippedTraySkin, false);
    this.audio.setSkinAudio(this.equippedTraySkin);
    this.field.isLocked = false;
  }

  // Tray Skins Carousel Mode (треугольные стрелки по бокам + карточка внизу)
  initTrayCarousel() {
    const prevBtn = document.getElementById('tray-prev-btn');
    const nextBtn = document.getElementById('tray-next-btn');
    const closeBtn = document.getElementById('tray-skin-close');
    const actionBtn = document.getElementById('tray-skin-action-btn');

    closeBtn?.addEventListener('click', () => {
      this.closeTrayCarousel();
      this.setNavActive('nav-home');
    });

    prevBtn?.addEventListener('click', () => {
      this.carouselIndex = (this.carouselIndex - 1 + this.traySkins.length) % this.traySkins.length;
      const skin = this.traySkins[this.carouselIndex];
      const isUnlocked = this.unlockedTraySkins[skin.id];
      this.field.setTraySkin(skin.id, true); // Physical bump bounce on switch!
      this.audio.setSkinAudio(skin.id);
      this.field.isLocked = !isUnlocked;
      this.field.onLockedTouch = () => this.showLockedNotice();
      this.audio.triggerRustle(0.5, 0.9, false);
      this.updateCarouselCard();
    });

    nextBtn?.addEventListener('click', () => {
      this.carouselIndex = (this.carouselIndex + 1) % this.traySkins.length;
      const skin = this.traySkins[this.carouselIndex];
      const isUnlocked = this.unlockedTraySkins[skin.id];
      this.field.setTraySkin(skin.id, true); // Physical bump bounce on switch!
      this.audio.setSkinAudio(skin.id);
      this.field.isLocked = !isUnlocked;
      this.field.onLockedTouch = () => this.showLockedNotice();
      this.audio.triggerRustle(0.5, 0.9, false);
      this.updateCarouselCard();
    });

    actionBtn?.addEventListener('click', () => {
      const skin = this.traySkins[this.carouselIndex];
      const isUnlocked = this.unlockedTraySkins[skin.id];
      const isEquipped = this.equippedTraySkin === skin.id;

      if (isEquipped) return;

      if (isUnlocked) {
        this.field.isLocked = false;
        this.equipTraySkin(skin.id);
        this.audio.setSkinAudio(skin.id);
        this.audio.triggerRustle(0.8, 1.2, false);
      } else if (this.coins >= skin.cost) {
        this.coins -= skin.cost;
        this.unlockedTraySkins[skin.id] = true;
        skin.unlocked = true;
        this.field.isLocked = false;
        this.equipTraySkin(skin.id);
        this.audio.setSkinAudio(skin.id);
        this.saveState();
        this.updateHUD();
        this.audio.triggerRustle(1.0, 1.5, false);
      } else {
        this.showLockedNotice();
      }
    });
  }

  // ===== Bottom Navigation =====
  setNavActive(id) {
    const nav = document.querySelector('.bottom-nav');
    const btns = Array.from(document.querySelectorAll('.nav-btn'));
    btns.forEach(b => b.classList.remove('active'));
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.classList.add('active');
    const idx = btns.indexOf(btn);
    const ind = document.getElementById('nav-indicator');
    if (ind && idx >= 0) {
      ind.style.transform = `translateX(${idx * 100}%)`;
    }
    if (nav) {
      nav.dataset.active = id;
    }
  }

  setThemeOfDay(theme) {
    this.currentTheme = theme;
    this.field.setTheme(theme);
    this.audio.setNight(theme === 'night');
    this.saveState();
    const el = document.getElementById('nav-time-icon');
    if (el) el.innerHTML = this.timeIcons[theme] || this.timeIcons.day;
  }

  closeAllScreens(except) {
    const hide = id => document.getElementById(id)?.classList.add('hidden');
    if (except !== 'shop') hide('shop-modal');
    if (except !== 'settings') hide('settings-screen');
    if (except !== 'soon') hide('soon-screen');
    if (except !== 'time') hide('time-carousel');
    if (except !== 'skins' && this.carouselActive) this.closeTrayCarousel();
  }

  initNavigation() {
    const show = id => document.getElementById(id)?.classList.remove('hidden');
    const goHome = () => {
      this.audio.unlock();
      this.closeAllScreens();
      this.setNavActive('nav-home');
    };

    document.getElementById('nav-home')?.addEventListener('click', goHome);
    document.getElementById('nav-shop')?.addEventListener('click', () => {
      this.audio.unlock();
      this.closeAllScreens('shop');
      this.renderUpgradesTab();
      this.renderLivingUiTab();
      show('shop-modal');
      this.setNavActive('nav-shop');
    });
    document.getElementById('nav-skins')?.addEventListener('click', () => {
      this.audio.unlock();
      this.closeAllScreens('skins');
      this.openTrayCarousel();
      this.setNavActive('nav-skins');
    });
    document.getElementById('nav-time')?.addEventListener('click', () => {
      this.audio.unlock();
      this.closeAllScreens('time');
      this.updateTimeCard();
      show('time-carousel');
      this.setNavActive('nav-time');
    });
    document.getElementById('nav-soon')?.addEventListener('click', () => {
      this.audio.unlock();
      this.closeAllScreens('soon');
      show('soon-screen');
      this.setNavActive('nav-soon');
    });
    document.getElementById('settings-btn')?.addEventListener('click', () => {
      this.audio.unlock();
      this.closeAllScreens('settings');
      this.renderSettings();
      show('settings-screen');
    });
    document.getElementById('settings-close-btn')?.addEventListener('click', goHome);
    document.getElementById('soon-close-btn')?.addEventListener('click', goHome);
    this.setNavActive('nav-home');
  }

  // Time-of-day carousel (бесплатное переключение День / Закат / Ночь)
  initTimeCarousel() {
    this.timeModes = [
      { id: 'day',    name: 'ДЕНЬ',   desc: 'Тёплый солнечный свет, золотой фон' },
      { id: 'sunset', name: 'ЗАКАТ',  desc: 'Янтарный вечерний свет на кончиках листьев' },
      { id: 'night',  name: 'НОЧЬ',   desc: 'Глубокий синий фон, лунный свет и сверчки' }
    ];
    this.timeIndex = Math.max(0, this.timeModes.findIndex(m => m.id === this.field.theme));

    document.getElementById('time-prev-btn')?.addEventListener('click', () => {
      this.timeIndex = (this.timeIndex + this.timeModes.length - 1) % this.timeModes.length;
      this.applyTimeMode();
    });
    document.getElementById('time-next-btn')?.addEventListener('click', () => {
      this.timeIndex = (this.timeIndex + 1) % this.timeModes.length;
      this.applyTimeMode();
    });
    document.getElementById('time-close')?.addEventListener('click', () => {
      document.getElementById('time-carousel')?.classList.add('hidden');
      this.setNavActive('nav-home');
    });
  }

  applyTimeMode() {
    const m = this.timeModes[this.timeIndex];
    this.setThemeOfDay(m.id);
    this.updateTimeCard();
    this.audio.triggerRustle(0.5, 0.9, false);
  }

  updateTimeCard() {
    const m = this.timeModes[this.timeIndex];
    const titleEl = document.getElementById('time-card-title');
    const descEl = document.getElementById('time-card-desc');
    if (titleEl) titleEl.textContent = m.name;
    if (descEl) descEl.textContent = m.desc;
  }

  // Settings screen: тумблеры звука/музыки, бонус +333 монет, сброс
  initSettings() {
    document.getElementById('sfx-toggle-btn')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.toggleSfx();
      this.renderSettings();
    });
    document.getElementById('music-toggle-btn')?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.toggleMusic();
      this.renderSettings();
    });
    document.getElementById('bonus-coins-btn')?.addEventListener('click', () => {
      this.audio.unlock();
      this.coins += 333;
      this.saveState();
      this.updateHUD();
      this.updateCarouselCard();
      this.audio.triggerRustle(1.0, 1.5, false);
      this.showToast('+333 ЗОЛОТЫХ МОНЕТ ДОБАВЛЕНО!');
    });
    const resetBtn = document.getElementById('reset-game-btn');
    resetBtn?.addEventListener('click', () => {
      if (resetBtn.dataset.armed) {
        delete resetBtn.dataset.armed;
        resetBtn.textContent = 'СБРОС';
        this.resetAllGameData();
      } else {
        resetBtn.dataset.armed = '1';
        resetBtn.textContent = 'ТОЧНО?';
        setTimeout(() => { delete resetBtn.dataset.armed; resetBtn.textContent = 'СБРОС'; }, 3000);
      }
    });
  }

  renderSettings() {
    const sfxBtn = document.getElementById('sfx-toggle-btn');
    const musicBtn = document.getElementById('music-toggle-btn');
    if (sfxBtn) { sfxBtn.textContent = this.audio.sfxEnabled ? 'ВКЛ' : 'ВЫКЛ'; sfxBtn.classList.toggle('equipped', this.audio.sfxEnabled); }
    if (musicBtn) { musicBtn.textContent = this.audio.musicEnabled ? 'ВКЛ' : 'ВЫКЛ'; musicBtn.classList.toggle('equipped', this.audio.musicEnabled); }
  }

  showLockedNotice() {
    this.audio.playStemFlick(this.audio.ctx?.currentTime || 0, 0.3, 0.4);
    const actionBtn = document.getElementById('tray-skin-action-btn');
    if (actionBtn) {
      actionBtn.style.transform = 'scale(1.1)';
      setTimeout(() => { actionBtn.style.transform = 'none'; }, 180);
    }
    const descEl = document.getElementById('tray-skin-desc');
    if (descEl) {
      const orig = descEl.textContent;
      descEl.textContent = 'ЛОТОК ЗАБЛОКИРОВАН! КУПИТЕ ДЛЯ ПОГЛАЖИВАНИЯ';
      descEl.style.color = '#ff6f6f';
      setTimeout(() => {
        descEl.textContent = orig;
        descEl.style.color = '';
      }, 1500);
    }
  }

  // 5-tap reset easter egg on the bottom wooden facade of the tray
  handleBottomTrayTap() {
    const now = performance.now();
    if (now - (this.lastBottomTapTime || 0) > 2500) {
      this.bottomTapCount = 0;
    }
    this.lastBottomTapTime = now;
    this.bottomTapCount = (this.bottomTapCount || 0) + 1;

    this.field.triggerBumpBounce();
    this.audio.playStemFlick(this.audio.ctx?.currentTime || 0, 0.3, 0.7);

    if (this.bottomTapCount >= 5) {
      this.bottomTapCount = 0;
      this.resetAllGameData();
    }
  }

  resetAllGameData() {
    try {
      localStorage.removeItem('tg_points');
      localStorage.removeItem('tg_coins');
      localStorage.removeItem('tg_gems');
      localStorage.removeItem('tg_upgrades');
      localStorage.removeItem('tg_unlocked_skins');
      localStorage.removeItem('tg_equipped_skin');
      localStorage.removeItem('tg_unlocked_tray_skins');
      localStorage.removeItem('tg_equipped_tray_skin');
      localStorage.removeItem('tg_theme');
    } catch (e) {}

    this.points = 0;
    this.coins = 0;
    this.gems = 0;
    this.field.touchCount = 0;
    this.upgrades = { dew: 0, breeze: 0, goldSprout: 0, luckyClover: 0 };
    this.unlockedSkins = { emerald: false, gold: false, aurora: false };
    this.unlockedTraySkins = { wheatgrass: true, sunflower: false, wheat: false, broccoli: false, alfalfa: false, radish: false };
    this.equippedSkin = 'none';
    this.equippedTraySkin = 'wheatgrass';

    this.applySkin('none');
    this.equipTraySkin('wheatgrass');
    this.applyUpgradesToField();
    this.updateHUD();

    if (this.zenQuoteEl) {
      const orig = this.zenQuoteEl.textContent;
      this.zenQuoteEl.textContent = 'СБРОС: ВСЁ НАЧАТО ЗАНОВО!';
      this.zenQuoteEl.style.color = '#fbf236';
      setTimeout(() => {
        this.zenQuoteEl.textContent = orig;
        this.zenQuoteEl.style.color = '';
      }, 3000);
    }
  }

  updateCarouselCard() {
    const skin = this.traySkins[this.carouselIndex];
    const isUnlocked = this.unlockedTraySkins[skin.id];
    const isEquipped = this.equippedTraySkin === skin.id;

    const titleEl = document.getElementById('tray-skin-title');
    const descEl = document.getElementById('tray-skin-desc');
    const actionBtn = document.getElementById('tray-skin-action-btn');

    if (titleEl) titleEl.textContent = skin.name;
    if (descEl) descEl.textContent = skin.desc;

    if (actionBtn) {
      if (isEquipped) {
        actionBtn.textContent = 'ВЫБРАНО';
        actionBtn.className = 'pixel-btn equipped';
        actionBtn.disabled = true;
      } else if (isUnlocked) {
        actionBtn.textContent = 'ВЫБРАТЬ';
        actionBtn.className = 'pixel-btn';
        actionBtn.disabled = false;
      } else {
        actionBtn.innerHTML = `КУПИТЬ ${skin.cost} ${ICO_COIN}`;
        actionBtn.className = 'pixel-btn';
        actionBtn.disabled = this.coins < skin.cost;
      }
    }
  }

  // Shop & Squeezer Exchange System (aberto pela bottom nav)
  initShop() {
    const shopModal = document.getElementById('shop-modal');
    const closeBtn = document.getElementById('close-shop-btn');

    closeBtn?.addEventListener('click', () => {
      shopModal?.classList.add('hidden');
      this.setNavActive('nav-home');
    });

    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const tab = btn.dataset.tab;
        document.querySelectorAll('#shop-modal .tab-pane').forEach(p => p.classList.remove('active'));
        document.getElementById(`pane-${tab}`)?.classList.add('active');

        if (tab === 'upgrades') this.renderUpgradesTab();
        if (tab === 'living-ui') this.renderLivingUiTab();
      });
    });

    // Squeezer exchange handlers
    document.getElementById('squeeze-100-btn')?.addEventListener('click', () => this.exchangePoints(100000, 10));
    document.getElementById('squeeze-500-btn')?.addEventListener('click', () => this.exchangePoints(500000, 60));
    document.getElementById('squeeze-2000-btn')?.addEventListener('click', () => this.exchangePoints(2000000, 320));

    // Telegram Stars Diamonds Pack purchases (муляж: щёлкают и дёргаются, но не начисляют)
    document.getElementById('buy-stars-50-btn')?.addEventListener('click', (e) => this.jiggleStarsButton(e.currentTarget));
    document.getElementById('buy-stars-250-btn')?.addEventListener('click', (e) => this.jiggleStarsButton(e.currentTarget));
    document.getElementById('buy-stars-1000-btn')?.addEventListener('click', (e) => this.jiggleStarsButton(e.currentTarget));

    // Gems to Coins exchange
    document.getElementById('exchange-gem-coins-btn')?.addEventListener('click', () => this.exchangeGemsForCoins(10, 150));
  }

  // Telegram Stars Button Jiggle & Click (муляж без начисления алмазов)
  jiggleStarsButton(btn) {
    this.audio.unlock();
    this.audio.playStemFlick(this.audio.ctx?.currentTime || 0, 0.5, 0.9);
    this.audio.triggerHapticPulse(1.2);

    if (btn) {
      btn.style.transform = 'scale(1.2) rotate(-3deg)';
      btn.style.borderColor = '#fbf236';
      setTimeout(() => {
        btn.style.transform = 'scale(0.9) rotate(3deg)';
        setTimeout(() => {
          btn.style.transform = 'none';
          btn.style.borderColor = '';
        }, 110);
      }, 100);
    }

    this.showToast('⭐ СКОРО В TELEGRAM STARS...');
  }

  // Exchange 10 Gems for 150 Coins
  exchangeGemsForCoins(gemCost, coinReward) {
    this.audio.unlock();
    if (this.gems < gemCost) {
      this.audio.playStemFlick(this.audio.ctx?.currentTime || 0, 0.4, 0.5);
      this.showToast('НЕ ХВАТАЕТ АЛМАЗОВ 💎 ДЛЯ ОБМЕНА!');
      return;
    }

    this.gems -= gemCost;
    this.coins += coinReward;
    this.audio.playGemChime();
    this.audio.triggerHapticPulse(1.2);
    this.saveState();
    this.updateHUD();
    this.updateCarouselCard();
    this.showToast(`ОБМЕНЯНО НА +${coinReward} МОНЕТ! 🪙`);
  }

  exchangePoints(costPoints, rewardCoins) {
    if (this.points < costPoints) {
      this.audio.playStemFlick(this.audio.ctx?.currentTime || 0, 0.4, 0.5);
      this.showToast('НЕ ХВАТАЕТ ОЧКОВ ТРАВЫ ДЛЯ ОТЖИМА СОКА!');
      return;
    }

    this.points -= costPoints;
    this.coins += rewardCoins;
    this.field.touchCount = this.points;
    this.audio.triggerRustle(0.9, 1.4, false);
    this.saveState();
    this.updateHUD();
    this.updateCarouselCard();
  }

  // Upgrades purchased with Coins
  renderUpgradesTab() {
    const container = document.getElementById('upgrades-container');
    if (!container) return;

    const upgradeDefs = [
      {
        id: 'dew',
        name: 'Утренняя роса',
        desc: 'Капли росы дают +30% очков за каждое касание',
        maxLevel: 10,
        baseCost: 500,
        costMult: 2.2
      },
      {
        id: 'breeze',
        name: 'Летний ветерок',
        desc: 'Авто-колыхание травы приносит пассивный доход очков/сек',
        maxLevel: 10,
        baseCost: 750,
        costMult: 2.3
      },
      {
        id: 'goldSprout',
        name: 'Золотые ростки',
        desc: 'Золотые травинки дают x12 очков; +6% шанс за уровень',
        maxLevel: 6,
        baseCost: 1200,
        costMult: 2.5
      },
      {
        id: 'luckyClover',
        name: 'Клевер удачи',
        desc: '+15% шанс 4-листного клевера с супер-бонусом очков',
        maxLevel: 6,
        baseCost: 1800,
        costMult: 2.4
      }
    ];

    container.innerHTML = '';
    upgradeDefs.forEach(u => {
      const curLvl = this.upgrades[u.id] || 0;
      const isMax = curLvl >= u.maxLevel;
      const cost = Math.round(u.baseCost * Math.pow(u.costMult, curLvl));

      const card = document.createElement('div');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div class="card-info">
          <div class="upgrade-name">${u.name} [Ур. ${curLvl}/${u.maxLevel}]</div>
          <div class="upgrade-desc">${u.desc}</div>
        </div>
        <button class="pixel-btn" id="buy-upg-${u.id}" ${isMax || this.coins < cost ? 'disabled' : ''}>
          ${isMax ? 'МАКС' : `${cost} ${ICO_COIN}`}
        </button>
      `;

      card.querySelector(`#buy-upg-${u.id}`)?.addEventListener('click', () => {
        if (this.coins >= cost && !isMax) {
          this.coins -= cost;
          this.upgrades[u.id] = curLvl + 1;
          this.applyUpgradesToField();
          this.saveState();
          this.updateHUD();
          this.renderUpgradesTab();
          this.audio.triggerRustle(0.8, 1.2, false);
        }
      });

      container.appendChild(card);
    });
  }

  // 3 Metallic Living UI Skins (Purchased directly with Points!)
  renderLivingUiTab() {
    const container = document.getElementById('living-ui-container');
    if (!container) return;

    const skins = [
      {
        id: 'none',
        name: 'Классический мох',
        desc: 'Строгий тёмный пиксель-интерфейс',
        cost: 0,
        unlocked: true
      },
      {
        id: 'emerald',
        name: 'Изумрудный хром',
        desc: 'Полированная металлическая рамка с пиксельным бликом',
        cost: 2000,
        unlocked: this.unlockedSkins.emerald
      },
      {
        id: 'gold',
        name: 'Золотой луч',
        desc: 'Золотая металлическая фаска с пошаговым блеском',
        cost: 6000,
        unlocked: this.unlockedSkins.gold
      },
      {
        id: 'aurora',
        name: 'Радужный титан',
        desc: 'Переливающийся ступенчатый хром циан/маджента',
        cost: 14000,
        unlocked: this.unlockedSkins.aurora
      }
    ];

    container.innerHTML = '';
    skins.forEach(s => {
      const isEquipped = this.equippedSkin === s.id;
      const isUnlocked = s.unlocked;

      const card = document.createElement('div');
      card.className = `skin-card ${isEquipped ? 'equipped' : ''}`;
      card.innerHTML = `
        <div class="card-info">
          <div class="skin-name">${s.name}${isEquipped ? ' [НАДЕТО]' : ''}</div>
          <div class="skin-desc">${s.desc}</div>
        </div>
        <button class="pixel-btn ${isEquipped ? 'equipped' : ''}" id="skin-btn-${s.id}">
          ${isEquipped ? 'НАДЕТО' : (isUnlocked ? 'НАДЕТЬ' : `${s.cost} ${ICO_HERB}`)}
        </button>
      `;

      card.querySelector(`#skin-btn-${s.id}`)?.addEventListener('click', () => {
        if (isEquipped) return;

        if (isUnlocked) {
          this.applySkin(s.id);
          this.renderLivingUiTab();
          this.audio.triggerRustle(0.6, 1.1, false);
        } else if (this.points >= s.cost) {
          this.points -= s.cost;
          this.field.touchCount = this.points;
          this.unlockedSkins[s.id] = true;
          this.applySkin(s.id);
          this.saveState();
          this.updateHUD();
          this.renderLivingUiTab();
          this.audio.triggerRustle(1.0, 1.5, false);
        } else {
          this.showToast('НЕ ХВАТАЕТ ОЧКОВ ТРАВЫ ДЛЯ ЖИВОГО ИНТЕРФЕЙСА!');
        }
      });

      container.appendChild(card);
    });
  }

  updateHUD() {
    if (this.pointsEl) this.pointsEl.textContent = this.points;
    if (this.coinsEl) this.coinsEl.textContent = this.coins;
    if (this.gemsEl) this.gemsEl.textContent = this.gems;
  }

  // In-game pixel toast через плашку цитат (вместо системного alert)
  showToast(text, color = '#fbf236') {
    if (!this.zenQuoteEl) return;
    clearTimeout(this.toastTimer);
    this.toastActive = true;
    this.zenQuoteEl.textContent = text;
    this.zenQuoteEl.style.color = color;
    this.zenQuoteEl.style.opacity = '1';
    this.toastTimer = setTimeout(() => {
      this.zenQuoteEl.style.opacity = '0';
      this.zenQuoteEl.style.color = '';
      this.toastActive = false;
      this.quoteVisible = false;
    }, 2400);
  }

  // Rare, gentle ambient zen quotes appearing only during calm idle moments (3-5s after touching grass)
  initQuotesRotation() {
    if (!this.zenQuoteEl) return;

    // Initial warm welcome fades out after 4 seconds
    setTimeout(() => {
      if (!this.toastActive) {
        this.zenQuoteEl.style.opacity = '0';
        this.quoteVisible = false;
      }
    }, 4500);

    // Idle check: triggers rarely (cooldown >= 30 seconds, idle pause >= 4 seconds)
    setInterval(() => {
      if (!this.zenQuoteEl || this.toastActive || this.quoteVisible) return;
      const now = performance.now();
      const idleTime = now - (this.lastInteractionTime || 0);
      const timeSinceLastQuote = now - (this.lastQuoteShownTime || 0);

      // Trigger quote only if player has rested hands for 4+ seconds and at least 30s passed since last quote
      if (idleTime >= 4200 && timeSinceLastQuote >= 30000) {
        this.quoteIndex = (this.quoteIndex + 1) % this.quotes.length;
        this.zenQuoteEl.textContent = this.quotes[this.quoteIndex];
        this.zenQuoteEl.style.opacity = '1';
        this.quoteVisible = true;
        this.lastQuoteShownTime = now;

        // Gently hide after 5 seconds of calm reading
        setTimeout(() => {
          if (this.quoteVisible && !this.toastActive) {
            this.zenQuoteEl.style.opacity = '0';
            this.quoteVisible = false;
          }
        }, 5500);
      }
    }, 1500);
  }

  startGameLoop() {
    let passiveAcc = 0;

    const loop = (now) => {
      const dt = Math.min(0.1, (now - this.lastTime) / 1000);
      this.lastTime = now;

      // Passive income from "Летний ветерок"
      if (this.upgrades.breeze > 0) {
        passiveAcc += dt;
        if (passiveAcc >= 1.0) {
          passiveAcc = 0;
          const inc = this.upgrades.breeze * 3;
          this.points += inc;
          this.field.touchCount = this.points;
          this.updateHUD();
        }
      }

      if (this.points !== this.field.touchCount) {
        this.points = this.field.touchCount;
        this.updateHUD();
      }

      this.field.update(dt);
      this.field.render();

      requestAnimationFrame(loop);
    };

    requestAnimationFrame(loop);
  }
}

// Start on DOM ready
window.addEventListener('DOMContentLoaded', () => {
  window.app = new TouchGrassApp();
});
