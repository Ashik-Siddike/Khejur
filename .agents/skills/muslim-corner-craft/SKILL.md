---
name: muslim-corner-craft
description: Design system, Arabian heritage storytelling rules, botanical accuracy, typography governance, and Blender-to-Three.js 3D pipeline for the Muslim Corner luxury dates website (Next.js + R3F + GSAP + Lenis). Load before designing, modeling 3D assets, writing copy, or building UI components in this workspace.
---

# Muslim Corner — Brand, Design & 3D Craft Bible

Use this skill whenever designing sections, creating or baking Blender 3D models, selecting colors/textures/fonts, writing botanical or Islamic heritage copy, or building Next.js / React Three Fiber components for **Muslim Corner**.

## 1. Core Narrative Philosophy

Muslim Corner is a **sensory storytelling flagship**, not a generic e-commerce grid. Every visitor must *feel* the life, heat, shade, sweetness, and sacred hospitality of the Arabian date palm (*Phoenix dactylifera*) **before** seeing a single product card or price.

The emotional arc unfolds like **one sacred Arabian day — from dawn under the palm canopy to Maghrib Iftar under lantern light**:
1. **Dawn** — Quiet canopy, ripening fruit swaying in desert morning air.
2. **Fall & Discovery** — Gravity detaches one ripe date; the visitor explores its living anatomy in interactive 3D (openable halves, glowing mesocarp, papery endocarp, grooved seed/pit).
3. **Midday** — The desert and oasis terroir (*moruvumi*, sandstone canyons, falaj water channels).
4. **Golden Afternoon** — Generational harvest craftsmanship, botanical ripening science, and sacred Quranic/Prophetic heritage.
5. **Maghrib Twilight** — The Iftar *Sofra* / Majlis table: breaking the fast with dates, water, hammered brass *dallah*, and stillness.
6. **Evening Tasting Room** — Curated collection showcase, sensory comparison, origin provenance, and keepsake gifting.

## 2. Color & Texture Discipline (ZERO Pure Black or Pure White)

Never use `#000000`, `#050505`, `#0a0a0a`, `#ffffff`, or `#f8f8f8` for backgrounds, cards, or primary ink. Every surface lives inside an organic Arabian pigment & daylight spectrum:

| Role / Act | Token Name | Hex | Inspiration |
| :--- | :--- | :--- | :--- |
| Dawn Parchment Ground | `--surface-dawn` | `#EDE3D0` | Sun-bleached limestone & desert silk |
| Sandstone Slab | `--surface-sandstone` | `#DFCEB4` | Honed travertine museum plinth |
| Warm Dune Ochre | `--surface-ochre` | `#C79361` | Wind-rippled Al-Ula sand |
| Sun-Baked Terracotta | `--surface-terracotta` | `#B56E42` | Mudbrick adobe & handmade clay |
| Burnt Canyon Clay | `--surface-clay-deep` | `#7C4227` | Late-afternoon sandstone cliff shadow |
| Oasis Sage Olive | `--accent-oasis` | `#3C4A33` | Mature date-palm fronds in shade |
| Sunlit Frond | `--accent-frond` | `#61704E` | Backlit palm leaflets |
| Honey Rutab Amber | `--accent-amber` | `#C87B2D` | Translucent ripe date flesh |
| Maghrib Lantern Glow | `--accent-lantern` | `#DC9B48` | Pierced brass fanous light |
| Antique Brushed Brass | `--accent-brass` | `#B88B4A` | Heirloom *dallah* & foil borders |
| Roasted Date Mahogany | `--ink-primary` | `#2D1C14` | Primary dark ink & deep umber sections |
| Espresso Date Bark | `--surface-twilight` | `#291B14` | Maghrib/Majlis deep ground (never black) |
| Warm Walnut Text | `--ink-secondary` | `#5B4333` | Secondary ink on parchment (verify ≥4.5:1) |
| Desert Linen Ink | `--ink-on-dark` | `#EFE3CE` | Primary ink on deep umber/mahogany |
| Warm Dune Muted | `--ink-muted-dark` | `#CDB99C` | Secondary ink on deep umber/mahogany |

### Required Tactile Textures (No Flat Color Slabs)
- Layer subtle procedural SVG/canvas grain (`2–4%` opacity) evoking uncoated cotton-rag paper, adobe limewash plaster, or sandstone pores.
- Use **Mashrabiya geometric lattice shadow masks** sparingly (slow sun-drift parallax across plaster walls) — never garish clipart borders or glowing neon stars.
- Use thin antique brass hairline dividers (`1px`, `#B88B4A` at `35–55%` opacity) and subtle Sadu woven geometric accent strips for section seals only.

## 3. Typography System & Font License Guardrails

### Local Downloaded Arabic-Style Latin Display Fonts (Audit Status)
The three downloaded font packs in `C:\Users\ashik\Downloads\Compressed\` are **DEMO / PERSONAL USE ONLY**:
- `RamadhanMubarok-Regular.otf` (Silverdav) — Primary candidate for restrained hero/chapter display wordmarks (`1–4 words MAX`). Requires commercial license before live launch.
- `Sacred Ramadhan.otf` (Sron Studio) — Alternate candidate; `NOTE !!!!.txt` warns of a **10x corporate license penalty** for unlicensed commercial use.
- `Eid Mubarak.otf/.ttf` (Font Kong) — Requires commercial license from `fontkong.com`.

**Rules for Arabic-style English display fonts:**
- Strictly **macro display moments only** (`Muslim Corner`, chapter titles of 1–4 words). Never use them for body paragraphs, navigation links, buttons, prices, or tasting tables.
- Always pair with **SIL-OFL commercial-free production fonts** via `next/font/google`:
  - **Editorial Body / Storytelling**: `Alegreya` (warm humanist calligraphic serif; 16–18px base, `line-height: 1.6`, `55–65ch` measure).
  - **Real Arabic Script Accents**: `El Messiri` or `Aref Ruqaa` or `Reem Kufi` (used for authentic single words/phrases like `نَخْل`, `خَلَال`, `رُطَب`, `تَمْر`, `كَرَم`).
  - **UI Labels, Spec Tables, Navigation & Numbers**: `Readex Pro` (native Latin + Arabic harmony; always enable `tabular-nums` for prices, yields, weights, GI scores, and countdowns).
  - **Optional Bangla Locale Toggle**: `Hind Siliguri` (clean Bengali readability if bilingual mode is activated).
- **Modular Scale**: `1.25` (Major Third) on desktop (`clamp()` only on H1/Display ceiling, fixed `16px` body floor, `14px` minimum for secondary metadata). No sub-14px reading text.
- **Weight on Dark Surfaces**: Step light ink on dark umber up by one weight (`500` instead of `400`) to prevent halation.

## 4. Botanical & Islamic Heritage Accuracy

### Ripening Stages (*Phoenix dactylifera*, ~200-day cycle)
1. **Hababouk** — Tiny creamy-white/translucent post-pollination sphere.
2. **Kimri** — Hard green, ~85% moisture, peak soluble tannins, astringent.
3. **Khalal (Busr)** — Color break (bright yellow or red), crisp like apple/pear, ~50–60% moisture; sucrose spikes (e.g., fresh *Barhi* eaten here).
4. **Rutab** — Softening from tip toward base, translucent amber/brown, ~30–45% moisture, honeyed invert sugars, delicate/perishable.
5. **Tamr** — Fully mature wrinkled skin, <25% moisture (down to ~10%), up to 80% dry-matter sugar, self-preserving caramel sweetness.

### Botanical Cross-Section Anatomy (Required for Interactive 3D Cutaway)
- **Exocarp (Epicarp)** — Thin outer skin, longitudinal wrinkles + faint natural sugar bloom.
- **Mesocarp** — Thick edible fleshy pulp (outer & inner zones with delicate fiber/tannin strands).
- **Endocarp** — Paper-thin translucent parchment lining around the seed cavity.
- **Seed / Pit (Stone)** — Hard oblong endosperm with prominent **ventral groove** and central **hilum** scar (tiny embryo opposite groove).

### Verified Heritage Citations
- **Quran — Surah Maryam (19:23–26)**: Fresh ripe dates (*rutab*) and stream provided as comfort during Maryam's (AS) labor.
- **Sunnah — Breaking Fast (Iftar)**: `Sunan Abu Dawud 2356` — fresh dates (*rutab*), else dried dates (*tamr*), else water.
- **Ajwa of Madinah**: `Sahih al-Bukhari 5445`, `Sahih Muslim 2047` — seven Ajwa dates in the morning.
- **Household Staple**: `Sahih Muslim 2046` — *"A house that has no dates in it, its people will go hungry."*
- **Historical Claim Hygiene**: Never fabricate exact farm names, harvest dates, lab certifications, organic seals, prices, or customer quotes until supplied by Muslim Corner. Label placeholder commercial specs clearly as sample/synthetic during prototyping.

## 5. Blender MCP → Three.js / Next.js 3D Pipeline

### Scene & Object Naming Contract
Keep modular, clean names inside every exported `.glb`:
- `palm_hero.glb`: `Palm_Trunk`, `Palm_Crown`, `Palm_Frond_*`, `Spadix_Stalk`, `Date_Cluster_*`, `Hero_Date_Attach`
- `date_cutaway.glb`: `Date_Half_Left_Exocarp`, `Date_Half_Left_Mesocarp`, `Date_Half_Left_Endocarp`, `Date_Half_Right_Exocarp`, `Date_Half_Right_Mesocarp`, `Date_Half_Right_Endocarp`, `Date_Seed_Pit`, `Date_Calyx_Cap`
- `iftar_table.glb` (optional scene vignette): `Brass_Dallah`, `Finjan_Cup_*`, `Clay_Bowl_Dates`, `Clay_Pitcher`, `Brass_Fanous`

### PBR Material & Baking Rules
- Bake procedural Cycles nodes into glTF-ready **2K (`2048×2048`)** or **1K** maps: Base Color (`sRGB`), Normal (`Non-Color`, Tangent), Roughness (`Non-Color`), optional Thickness map (`Non-Color`) for flesh translucency.
- Compress with `@gltf-transform/cli` (**Draco** geometry + **KTX2/Basis** textures) targeting `< 1.8 MB` for `date_cutaway.glb` and `< 3.5 MB` for `palm_hero.glb`.
- Inside Three.js (`MeshPhysicalMaterial`):
  - **Exocarp**: `roughness: 0.35–0.72` (via map), subtle `sheen: 0.65`, `sheenRoughness: 0.85`, `sheenColor: #D8C5B0` to emulate natural crystalline sugar bloom.
  - **Mesocarp (Flesh)**: `transmission: 0.28–0.38` on desktop high tier (`0.0` fallback on mobile/low tier with baked amber SSS albedo!), `thickness: 1.4`, `ior: 1.45`, `attenuationColor: #C86C24`, `attenuationDistance: 0.55`.
  - **Endocarp**: Paper-thin matte `#D9C5A8`, `roughness: 0.88`, `opacity: 0.92`, double-sided.
  - **Seed / Pit**: Deep roasted umber `#5F3A22`, `roughness: 0.42–0.58`, crisp normal map emphasizing the ventral groove and hilum.

### Performance & Accessibility Rules
- Dynamic-import all R3F `<Canvas>` modules with `{ ssr: false }`.
- Clamp `<Canvas dpr={[1, 2]} />`, enable `<AdaptiveDpr pixelated />`, and drive Lenis + GSAP ScrollTrigger from **one unified `gsap.ticker` loop**.
- Always provide:
  - A tactile **desktop + touch cutaway slider** alongside scroll progress so users can freely inspect the flesh and seed.
  - A graceful **`prefers-reduced-motion`** fallback and static high-res WebP poster render for low-end/non-WebGL devices.
  - Keyboard-accessible controls for variety switching, cutaway open/close, and sound toggle.

## 6. Motion & Sound Grammar
- Physical referent: **warm desert air, hanging fronds, gravity's unhurried fall, silk lifting off parchment**.
- Easing: custom slow-settle curves (`cubic-bezier(0.22, 1, 0.36, 1)`); zero bouncy cartoon springs or frenetic parallax.
- Optional opt-in ambient soundscape (muted by default, gentle toggle in header): soft palm-breeze rustle, delicate ceramic/wood tap on stage switch, muted Maghrib serenity.
