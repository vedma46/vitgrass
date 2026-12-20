# Touch Grass 🌿 (Потрогай Траву) — Project Context & Game Design Rules

## 1. Vision & Core Philosophy
- **Core Mechanic**: Meditative, chill top-down wheatgrass tray simulation. The primary joy is the physical tactile feel of brushing/swiping through thousands of elastic pixel-art grass blades with crunchy retro audio and soothing ambiance.
- **Perspective**: Frontal top-down view (вид строго сверху на поднос с сочным зеленым витграссом).
- **Art Style**: True Pixel Art (180×320 internal canvas resolution, scaled crisp with `image-rendering: pixelated; crisp-edges`). UI sprites come from `assets.psd` in `assets/ui/` (1 sprite px = 1 world px). Typography: `ThinPixel7` bitmap-style font (Press Start 2P kept as fallback only).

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

### 4.1. World-pixel grid — THE MOST IMPORTANT RULE
- Canvas: **180×320 internal world pixels**, 9:16 portrait, upscaled with `image-rendering: pixelated`.
- **ALL DOM UI lives on the same world-pixel grid via `--px`**: `.screen-frame` has
  `container-type: inline-size` and `--px: calc(100cqw / 180)` — so `1 world px = var(--px)`
  equals exactly one canvas pixel on screen, at ANY viewport size.
- **Every size/offset/font-size/padding/gap in UI CSS must be `calc(var(--px) * N)`** with N = pixels
  in the PSD file (`assets.psd`, 180×320). Raw `px` is forbidden inside `.screen-frame`
  (allowed only outside the world: `.screen-frame`'s own wooden rim, `.arcade-cabinet` padding,
  and the living-ui glint ring which is intentionally left as-is).
- Sprites from `assets/ui/` are authored **1 sprite px = 1 world px**: display a `22×12` asset at
  `calc(var(--px) * 22)` wide (`height:auto`) or as `background-size: 100% 100%` on an element sized
  in `--px`. Never show them at natural CSS size — that renders half scale.
- Stepped pixel corners: PSD frames are **2px outlines** with a 2-step corner cut
  (cut 4px at rows 0-1, 2px at rows 2-3). As `border-image` they slice at **4** and render with
  `border-width: calc(var(--px) * 4)`. Solid panels/buttons slice at **6** (`9slice_*`, 14×14) with
  `border-width: calc(var(--px) * 6)` and the `fill` keyword.
- **NEVER set `background-color` / `background:` on an element that uses `border-image`** —
  a rectangular background bleeds visibly into the transparent stepped corners
  ("подложка выступает из-под рамок"). If a colored fill is needed, BAKE it into a new PNG slice
  (PIL script) and switch `border-image-source`. Existing variants:
  `9slice_dark_panel`, `9slice_green_btn`, `9slice_gold_btn`, `9slice_blue_btn`, `9slice_red_btn`,
  `9slice_violet_panel` (all 14×14, slice 6). Baked fixed-size frames: `btn_settings.png`,
  `btn_close.png` (14×14), `top_*_frame.png` (badges), `zen_quote_frame.png` (124×28),
  `start_popup_frame.png` (138×161), `start_touch_button.png` (76×24).
- The header's black "podlozhka" strip (PSD layer `x copy`, 170×14) is implemented as
  `.header-top::before` with `z-index: -1` — it fills the transparent badge interiors AND acts as
  their 1px drop shadow, exactly like the PSD. Badges themselves must NOT carry their own
  `drop-shadow` filter (double shadow).
- Every icon/btn has a built-in 1px black bottom shadow: `filter: drop-shadow(0 var(--px) 0 #000)`
  (PSD draws it as a real pixel row).
- Font: `ThinPixel7` (fonts/thin_pixel-7.ttf), `--pixel-font`. Sizes in world px (~8-12).

### 4.2. Other constraints
- Navigation: Fixed bottom menu bar (`ЛОТКИ`, `МАГАЗИН`, `ТРОГАТЬ`, `НЕБО`, `СКОРО`), height
  `calc(var(--px) * 34)`, sliding `.nav-indicator` frame (36×34 PSD sprite, 20% width, translateX steps).
- Smoothness: Normalized physics damping (`dt * 60`) and sub-stepping input interpolation for buttery 120Hz iPhone ProMotion feel across all devices and PC monitors.
- Zero external image or audio asset dependencies beyond `assets/ui/` PNGs + `fonts/` (all sounds Web Audio API).
- High performance: 60-120 FPS spatial grid for collision detection.
- Persistence: `localStorage` saves points, coins, upgrades, unlocked tray skins, equipped tray skin, and living UI skin.

## 5. Butterfly Visitor
- Раз в ~минуту (45–75с) над газоном порхает пиксельная бабочка с белой обводкой: 7 палитр, 4 характера полёта (flitter/drifter/jitter/percher — последний садится отдохнуть).
- Тап по бабочке → +1 монета, вспышка искр, хрустальный перезвон, она улетает вверх.
