# Touch Grass 🌿 (Потрогай Траву) — Project Context & Game Design Rules

## 1. Vision & Core Philosophy
- **Core Mechanic**: Meditative, chill top-down wheatgrass tray simulation. The primary joy is the physical tactile feel of brushing/swiping through thousands of elastic pixel-art grass blades with crunchy retro audio and soothing ambiance.
- **Perspective**: Frontal top-down view (вид строго сверху на поднос с сочным зеленым витграссом).
- **Art Style**: True Pixel Art (180×320 internal canvas resolution, scaled crisp with `image-rendering: pixelated; crisp-edges`). All icons are custom pixel-art SVGs (no emojis). Slanted pixel typography (`Press Start 2P` with dynamic forward slant for that sharp retro arcade edge).

## 2. Economy & Closed-Loop Systems
- **Balance philosophy**: прогрессия намеренно вязкая — покупки должны ощущаться ценными достижениями, а не раздаваться на старте. Кнопка «+333 монет» в настройках — дев-чит для тестов, не трогать.
- **Points (Очки травы 🌿)**:
  - Earned by physically touching / stroking wheatgrass blades (~0.12 очка за травинку за свайп; золотые x10).
  - Used directly to purchase **Живой интерфейс (Living Shimmering UI)** skins.
  - Can be exchanged in the Shop into **Монеты (Coins 🪙)** via the Vitgrass Squeezer (Соковыжималка) — курс намеренно жестокий (10,000:1 и круче):
    - Малый шот: 100,000 🌿 → 10 🪙
    - Бокал фреша: 500,000 🌿 → 60 🪙
    - Фермерский кувшин: 2,000,000 🌿 → 320 🪙
- **Coins (Монеты 🪙)**:
  - Earned via exchanging Points into freshly squeezed Vitgrass juice & coins.
  - Tray skins cost coins: Подсолнух 150, Пшеница 400, Брокколи 900, Люцерна 1600, **Фиолетовый редис 2800** (корона коллекции — самый дорогой, потому что самый красивый).
  - Used to purchase gameplay upgrades (монеты, цена растёт за уровень, прогрессия долгая и дорогая):
    1. *Утренняя роса (Morning Dew)*: +30% очков за касание. 500🪙 ×2.2, 10 ур.
    2. *Летний ветерок (Gentle Breeze)*: пассивный доход очков. 750🪙 ×2.3, 10 ур.
    3. *Золотые ростки (Golden Sprouts)*: золотые травинки x12 очков, +6% шанс/ур. 1200🪙 ×2.5, 6 ур.
    4. *Клевер удачи (Lucky Clovers)*: +15% шанс 4-листного клевера/ур (cap 95%). 1800🪙 ×2.4, 6 ур.
- **Diamonds (Алмазы 💎 за Telegram Stars ⭐)**:
  - Premium in-app currency for Telegram Mini App. Пока МУЛЯЖ: кнопки паков не начисляют алмазы, только щёлкают и показывают тост «СКОРО В TELEGRAM STARS...».
  - Packs in Shop: 50 💎 for 25 ⭐, 250 💎 for 100 ⭐, 1000 💎 for 350 ⭐.
  - Exchangeable into Coins (10 💎 → 150 🪙).
  - Supports `window.Telegram.WebApp.openInvoice` and local instant fulfillment with crystal chime audio and Taptic Engine feedback.
- **Живой интерфейс (Living Shimmering UI)**:
  - Bought directly with Points (Очки травы):
    1. **Изумрудный хром (Emerald Shimmer)** (2,000 🌿)
    2. **Золотой луч (Golden Sunbeam)** (6,000 🌿)
    3. **Радужный титан (Astral Aurora)** (14,000 🌿)
  - Equipped skin persists in localStorage and animates radiant light reflections across button borders.

## 3. Audio & Haptic Feedback Rules
- **Sound Effect ("ТРРР-ВШШШШ!")**:
  - Synthesized via Web Audio API.
  - Bitcrushed 8-bit noise downsampled with comb-filtered resonant bandpass.
  - Lower, tactile ratchet frequency (clicky comb-like resistance of dense elastic blades).
- **Meditative Music**:
  - Procedural relaxing pentatonic chiptune arpeggios on soft triangle/sine waves with tape echo and wind ambience.
- **Haptic Vibration**:
  - **Only on touchscreen devices** (`pointerType === 'touch'` or touch events), **never on mouse**.
  - Short, light micro-ticks (`navigator.vibrate([10])` throttled to ~70ms) delivering a subtle ~20% tactile tick.

## 4. Technical Constraints & UI Architecture
- Canvas: 180×320 internal pixel resolution in 9:16 portrait ratio (`image-rendering: pixelated; crisp-edges`).
- Navigation: Fixed bottom menu bar (`ЛОТКИ`, `МАГАЗИН`, `ТРАВА`, `НЕБО`, `СКОРО`) permanently accessible over all screens.
- Smoothness: Normalized physics damping (`dt * 60`) and sub-stepping input interpolation for buttery 120Hz iPhone ProMotion feel across all devices and PC monitors.
- Zero external image or audio asset dependencies (all graphics procedural or pixel SVG, all sounds Web Audio API).
- High performance: 60-120 FPS spatial grid for collision detection.
- Persistence: `localStorage` saves points, coins, upgrades, unlocked tray skins, equipped tray skin, and living UI skin.

## 5. Butterfly Visitor
- Раз в ~минуту (45–75с) над газоном порхает пиксельная бабочка с белой обводкой: 7 палитр, 4 характера полёта (flitter/drifter/jitter/percher — последний садится отдохнуть).
- Тап по бабочке → +1 монета, вспышка искр, хрустальный перезвон, она улетает вверх.
