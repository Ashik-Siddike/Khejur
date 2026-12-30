# Muslim Corner — Complete Asset Hunt & Production Checklist

This checklist tells you **every exact asset to search for, photograph, license, or prepare** while the website is being built. Because the site uses **procedural 3D WebGL geometry & Canvas PBR textures out of the box**, the app already runs smoothly before these arrive — and every item below **drops straight into `public/` or `src/app/fonts/`** to push the visuals to museum-grade photorealism.

> **Palette Rule for Every Photo / Video / 3D Asset:**
> Avoid sterile pure-white studio cutouts and cold pitch-black backgrounds. Look for warm sunlight, desert sand, adobe plaster, raw linen, terracotta clay, olive fronds, hammered brass, and golden Maghrib shadows.

---

## 1. Fonts & Commercial Licensing (Priority: High)

Your three downloaded packs in `C:\Users\ashik\Downloads\Compressed\` are **DEMO / PERSONAL USE ONLY**:

| Font | Location | Status | Action Before Public Launch |
| :--- | :--- | :--- | :--- |
| **`RamadhanMubarok-Regular.otf`** | `Downloads\Compressed\ramadhan_mubarok\` | **Active locally in dev prototype** (`src/app/fonts/`) | Purchase commercial license from **Silverdav** (`silverdav.com` / Creative Fabrica / MyFonts) — OR switch to SIL-OFL Google Fonts in `src/app/layout.tsx`. |
| **`Sacred Ramadhan.otf`** | `Downloads\Compressed\sacred_ramadhan\` | Not bundled (10× corporate penalty notice!) | Only use after purchasing from **Sron Studio** (`sronstudio.com`). |
| **`Eid Mubarak.otf / .ttf`** | `Downloads\Compressed\eid_mubarak.zip` | Not bundled | Only use after purchasing from **Font Kong** (`fontkong.com`). |

Already commercial-free via `next/font/google` (SIL-OFL):
- **Alegreya** (Editorial storytelling serif)
- **Aref Ruqaa** (Authentic Arabic calligraphy accents: `نَخْل`, `رُطَب`, `تَمْر`, `إِفْطَار`, `كَرَم`)
- **Readex Pro** (Clean Latin + Arabic UI & tabular numbers)
- **Hind Siliguri** (Ready for Bangla `বাংলা` toggle)

---

## 2. 3D Models (Blender MCP or Purchased/Free GLB)

Place optimized `.glb` files inside **`public/models/`** (compressed via Draco + KTX2).

| Target File | Exact Parts Needed (Blender Names) | Max File Size | Free / Paid Search Keywords |
| :--- | :--- | :---: | :--- |
| `public/models/palm_hero.glb` | `Palm_Trunk`, `Palm_Crown`, `Palm_Frond_*`, `Spadix_Stalk`, `Date_Cluster_*`, `Hero_Date_Attach` | `≤ 3.5 MB` | Sketchfab / Poly Haven: *"Phoenix dactylifera date palm tree"*, *"Arabian date palm fruit bunch"* |
| `public/models/date_cutaway.glb` | `Date_Half_Left_Exocarp/Mesocarp/Endocarp`, `Date_Half_Right_Exocarp/Mesocarp/Endocarp`, `Date_Seed_Pit` (with ventral groove + hilum), `Date_Calyx_Cap` | `≤ 1.8 MB` | Best built in **Blender MCP** (start Blender → `N` sidebar → MCP for Blender → Connect to `localhost:9876`) |
| `public/models/iftar_dallah.glb` *(optional)* | `Brass_Dallah`, `Finjan_Cup_*`, `Clay_Bowl_Dates` | `≤ 2.5 MB` | Sketchfab: *"Arabic brass dallah coffee pot low poly PBR"* |

---

## 3. High-Resolution Editorial Photography (Place in `public/images/`)

Use Unsplash, Pexels, licensed shoots, or your own studio photography (prefer **WebP/AVIF**, warm natural golden-hour lighting, zero watermarks):

| File Path | Recommended Aspect & Resolution | Subject / Search Keywords |
| :--- | :---: | :--- |
| `public/images/hero-palm-poster.webp` | `16:9` · `2400×1350` | Golden morning date palm canopy with hanging golden/amber dates, calm open left sky |
| `public/images/desert-alula.webp` | `16:9` · `2400×1350` | *"Al-Ula sandstone canyon date palm oasis golden hour"* |
| `public/images/desert-madinah.webp` | `4:3` · `1600×1200` | *"Madinah date palm grove volcanic soil sunrise"* |
| `public/images/desert-qassim.webp` | `4:3` · `1600×1200` | *"Buraidah Saudi Arabia golden desert palm harvest"* |
| `public/images/desert-alahsa.webp` | `4:3` · `1600×1200` | *"Al-Ahsa oasis irrigation channel date palms UNESCO"* |
| `public/images/iftar-sofra.webp` | `16:9` · `2400×1350` | *"Arabian majlis iftar table brass dallah clay bowl dates linen mashrabiya shadow"* |
| `public/images/gifting-box.webp` | `16:9` · `2000×1125` | *"luxury rigid sand cotton dates gift box embossed brass linen"* |

### Variety Close-Up Portraits (`4:5` · `1000×1250`, warm travertine/linen surface)
Save inside `public/images/varieties/`:
- `ajwa.webp` — Dark matte finely wrinkled Madinah Ajwa dates
- `medjool.webp` — Large plump glossy mahogany Medjool dates
- `sukkari.webp` — Golden-amber caramel Sukkari dates
- `safawi.webp` — Dark smooth elongated Safawi / Kalmi dates
- `mabroom.webp` — Long slender tightly wrinkled amber-brown Mabroom dates
- `anbara.webp` — Large reddish-brown velvety Anbara dates
- `sagai.webp` — Iconic two-toned golden-tip & brown-body Sagai dates
- `khalas.webp` — Sticky-soft golden-amber Al-Ahsa Khalas dates
- `barhi.webp` — Fresh crisp yellow Khalal Barhi dates on stalk (bonus!)
- `mazafati.webp` — Silky dark high-moisture Bam Mazafati (Kimia) dates

*(Until real photos arrive, the site renders custom botanical SVG specimens + live Three.js procedural 3D date shaders matched to each cultivar's authentic color and texture.)*

---

## 4. Short Atmospheric Video Loops *(Optional — Place in `public/video/`)*

Muted, seamless, compressed MP4/WebM (`≤ 4 MB` each, `10–15 sec`):
- `oasis-breeze.mp4` — Slow palm fronds swaying against warm morning desert sky
- `oud-smoke.mp4` — Subtle slow wisp of incense smoke over warm dark umber (for Iftar Sofra)

---

## 5. Ambient Audio Loops *(Optional — Place in `public/audio/`, muted by default!)*

Royalty-free WAV/MP3 (`≤ 1 MB` compressed, loopable):
- `desert-breeze.mp3` — Gentle warm wind rustling dry palm leaves (Search: *"soft palm leaves wind ambience royalty free"*)
- `wood-tap.mp3` — Delicate ceramic/wood foley click for switching varieties or opening the cutaway

*(Our app currently synthesizes a subtle Web Audio API desert-breeze + ceramic tap automatically when toggled on, zero external download needed!)*

---

## 6. Real Business & Authenticity Data (Needed Before Going Live)

Currently all prices, stock states, harvest lot numbers, and contact details are **clearly labeled as illustrative/sample placeholders**. Please prepare:
- [ ] Exact varieties **Muslim Corner** sells + pack weights (`250g`, `500g`, `1kg`, gift chest) + real BDT/USD prices
- [ ] Real origin & farm/importer documentation (especially for genuine Madinah **Ajwa** lot verification!)
- [ ] Delivery regions, cold-chain storage notes (for *Rutab* / *Mazafati*), and return/freshness policy
- [ ] Phone/WhatsApp order number, email, Facebook/Instagram handles, and Dhaka/regional showroom address
- [ ] Brand SVG logo mark (if you have one beyond the **Muslim Corner** wordmark)
