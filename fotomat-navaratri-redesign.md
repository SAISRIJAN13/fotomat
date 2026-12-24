# FotoMat × Navaratri — Redesign Spec

Product and design spec for turning FotoMat into a Navaratri digital photobooth. Sections A–S follow the deliverable list in the original brief. The priority matrix (S) is the ranked build order. Prepared 6 October 2026.

## Context and assumptions

- **Timing.** Sharad Navaratri 2026 runs 11–19 October, with Dussehra on 20 October (per published 2026 Navaratri calendars; confirm against your event's own calendar, since local observance can differ). From 6 October that leaves five days to ship before night one, so scope and ranking are built around that.
- **The biggest fix isn't visual.** If the flow is still sign-up → dashboard → booth, the largest conversion gain is letting people reach the camera without an account.
- **Codebase not inspected.** Section R assumes static HTML/CSS/vanilla JS, Supabase auth and Vercel hosting. Verify against the repo before building. File and function names are proposals.
- **Claims to verify before they ship in copy:** "No sign-up" (only once guest mode exists) and any "photos stay on your device" line (only if nothing uploads).

**Contents:** A Product strategy · B Information architecture · C Visual direction · D Landing page · E Camera · F Filters · G Frames · H Stickers · I Editor · J Photo output · K Gallery · L Mobile UX · M Desktop UX · N Motion · O Microinteractions · Copy bank · P Accessibility · Q Performance · R Frontend implementation · Critique · S Priority matrix · Next steps · Appendix: `tokens.css` starter

---

## A. Product strategy

- **For:** friend groups at Navaratri events, on phones, one-handed, in dim coloured light, often passing one device around.
- **Feeling:** "wait, I want to try this" → "okay, that actually looks good" → "sending this to the group."
- **Primary conversion:** first shutter press. Second: strip saved or shared.
- **Different because:**
  - Navaratri shapes the design system (motion, shape, pattern) rather than decorating it.
  - It works with no account and is built for groups.
  - The output carries a signature people recognise without the logo.
- **Retention:** one new frame per night for nine nights gives people a reason to return. Build it as a swappable theme pack so the next festival or school event reuses the same machinery. Every shared strip also carries your URL, which is free distribution.

## B. Information architecture

**Home → Booth → Strip → (optional) Edit → Save / Share → Next group**

- "Your roll" sits off to the side. The account prompt appears after the first download ("keep your strips on every device"), not before the first photo.
- Nav is only: wordmark, Frames, Your roll, Sign in.
- Deep links like `/booth?frame=night3` mean any frame card, story or WhatsApp link opens the camera pre-set.
- On a shared device, "Next group" on the result screen resets instantly with no login.
- Today's dashboard becomes "Your roll" instead of a gate.

## C. Visual direction

**Direction chosen:** Festival Camera (D) as the skeleton, Digital Garba's (A) circular motion as the signature, and Retro (E) for one strip layout and the mono metadata type.

- Contemporary Indian (B) is premium but too slow to hook someone in 3 seconds, so it survives only as one frame.
- Digital Dandiya (C) works for stickers and Youth frames but reads as a template on its own.

### Palette

| Token | Hex | Job |
|---|---|---|
| night-900 / 800 / 700 | #140F2B / #1E1740 / #2B2160 | page / cards / raised |
| cream | #FFF3DC | text (≈17:1 on night-900) |
| cream-dim | #CFC3E6 | secondary text (≈11:1) |
| marigold | #FFB400 | action only: CTA, shutter, active state. Night text on it ≈10:1 |
| rani | #E5197A | brand accent: large text, icons, borders only (≈4.2:1) |
| vermilion | #FF4B2B | hot accent, sparingly (≈5.5:1) |
| purple | #5B2A9E | secondary surfaces, gradient mid |
| gold-line | #E7B65C at 25–40% | 1px hairlines only, never fills |

Contrast ratios are computed approximations. Re-check final values in a contrast tool.

- **Marigold owns "action."** Nothing else is marigold-filled, so the eye finds the CTA and shutter instantly.
- **Two gradients only.** Dusk (night-900 → #2B1459 → #5B1750, vertical) for backgrounds. Flame (vermilion → saffron #FF8A1F → marigold) for the flash, capture glow and strip header.

### Type

- Bricolage Grotesque, variable: 800 condensed for display, 500 for UI.
- DM Mono for metadata ("NIGHT 3 · 11 OCT").
- Festival words (Navaratri, Garba, Night 1–9) are outlined to SVG paths, so no third font loads.
- Scale: display 56–88px, h2 28px, body 16–18px, meta 12px caps.

### Shapes and surfaces

- Arch-top (mehrab) for the booth, hero and strip header. Pills for chips. 20px cards. Circles for controls.
- Shadows are soft and night-tinted. Glow is marigold, and only on CTA and shutter.
- Borders are 1px gold-line.
- Bandhani dot texture at ≤6% on backgrounds only, never on photos.
- Icons: 2px stroke, round caps, circle-based. Filled marigold when active.

### Photography

Real, consented, warm, high-contrast group shots mid-movement. No stock. Until you have those, use vector silhouettes labelled "example."

### Culture as system, not decoration

| Element | Becomes |
|---|---|
| Garba | The Garba Ring (below) |
| Dandiya | Paired 45° lines: dividers, active underline, Youth frame corner cuts |
| Bandhani | Dot micro-pattern: backgrounds, skeleton loaders, frame border zones |
| Mirror work | Small circular "mirrors" with a glint on selected states (no glass blur) |
| Rangoli | One 8-fold seed motif at three scales: hero geometry, frame corners |
| Diya / lights | Warm glow, reserved for action |
| Jewellery | Gold hairlines, tiny dot clasps |
| Textile | Frame borders, strip edges |

- **Cultural rule:** no deity imagery, sacred symbols or sacred text on stickers or filters. Stay with dance, textile and light, and have someone from the community review before launch.

### Signature: the Garba Ring

Nine dots in a circle (nine nights). It is the shutter button, the 3·2·1 countdown (dots light in sequence), the loader (chase) and the reveal (iris wipe). The footer of every exported strip carries the same nine dots, with N lit for the night it was shot. That is recognisable without a logo, and it is a true date marker, not decoration.

## D. Landing page

### Hero (one phone screen)

- **H1:** "Your Garba night, in four frames."
- **Sub:** "Pick a frame, pose with your people, save the strip."
- **CTA:** "Take photo →", with "Free. No sign-up." beneath it. Only print that once guest mode actually ships.
- **Secondary:** "See frames" as a text link.
- **Visual:** an arch-shaped booth running a 6-second CSS-only loop: ring counts 3·2·1, flash, a strip slides out. It pauses off-screen and shows a static poster under reduced motion.
- **Date chip:** "Navaratri starts Sun 11 Oct," then "Night 3 of 9," then after 20 Oct "See you next year." It is date-driven, so nothing is faked.

### Below the hero

1. Tonight's frame plus all frames as horizontal cards. Each card is a deep link into the camera.
2. Eight look chips with one before/after sample.
3. One line: "Pose. Pick. Post."
4. Footer.

### CTA spec

- 56px high, marigold fill, night text, 20px bold. The arrow slides 4px on hover. Press scales to 0.97 in 90ms. Glow shows on hover and focus only.
- On mobile, a sticky bottom CTA appears once the hero scrolls away.
- Cursor-reactive light is desktop-only, two layers, and off under reduced motion.
- Design a 1200×630 link-preview image. In WhatsApp and Instagram chats, that preview is the first FOMO touchpoint.

**Visual FOMO without fake numbers:** the booth loop, frame cards, example strips and the real countdown. If a frame is event-exclusive, say so with its dates.

## E. Camera

### Mobile layout

- Full-bleed `100dvh` viewfinder, mirrored for the front camera, with the chosen frame live over it so what you see is what you get.
- Top row: close, timer chip (3/5/10), flip, screen-light.
- Bottom, in the thumb zone: four strip slots, a Look/Frame rail, and an 80px Garba Ring shutter. Mode toggle: 1 photo / Strip (default) / Group (wider crop, 5s timer). A small upload icon sits at the edge.

### Capture sequence

1. Tap, then ring countdown 3·2·1 at 800ms ticks.
2. Flash (60ms up, 220ms down, warm white capped at 85%), shutter sound, 15ms haptic.
3. The photo lands in its slot (280ms).
4. The next shot auto-arms after 600ms with a quick 2·1.
5. After the last shot, the slots slide into a strip (480ms), the iris wipe plays, and a short marigold-petal burst runs (≤600ms, 24 DOM nodes).
6. The result screen appears with Download already live.

A full strip takes about 9 seconds. Tap any slot to retake just that frame, and tap the shutter mid-countdown to cancel.

### States

- **Pre-permission:** ring graphic, "Camera's the whole booth," then the browser prompt only after the tap, never on page load. Add a privacy line like "Photos stay on your device" only if it is literally true in your code.
- **Denied:** "Camera's blocked. Fix takes 10 seconds," with iOS and Android steps, Try again, and Upload a photo instead (`<input type=file accept=image/* capture=user>`).
- **Unavailable / in-app browser:** many WhatsApp and Instagram webviews break camera access, so detect them and show "Open in Chrome/Safari" with a copy-link button. Your sharing channels are exactly where this bites.
- **Loading:** ring chase, "Warming up the booth," capped around 1–2s.
- **Error:** "Camera hiccup" with Retry.
- **Low light:** screen-fill warm light for the front camera, plus a brightness lift.

## F. Filters

| Look | Card line | Build |
|---|---|---|
| Mela | Warm, golden, party-ready | Warm tint, small contrast lift |
| Garba | Louder colour, glowing edges | Saturation +25–30%, magenta/orange edge light |
| Aaina | Little glints of mirror work | Sparkle overlay (screen blend) near edges and highlights |
| Bandhani | Dots around the edges | Dot pattern in border zone only |
| Raat | Festival night, cinematic | Lifted shadows, warm highlights, cool-magenta shadows |
| Digicam | 2004 camera energy | Soft bloom, slight fade, orange date stamp |
| Filmi | Cinema-warm skin, deep blacks | Warm skin, rich contrast, soft halation |
| Clean | Just better light | Gentle exposure and contrast lift |

- **Faces stay natural:** hue shift ≤±10°, patterns and glints live in the border zone, never on the face. Test across the full range of skin tones, since warm looks easily orange-ify darker skin.
- **Preview:** grab one frozen frame at camera start and CSS-filter eight thumbnails from it. No per-frame work in the rail.
- **Active state:** marigold ring plus bold name, not colour alone.
- **Before/after:** press and hold the viewfinder to see the original.

## G. Frames

| Personality | Frame | Built from |
|---|---|---|
| Minimal | Thin Line | Gold hairline, mono date |
| Maximal | Rangoli Full | Rangoli seed in corners, dot border |
| Youth | Dandiya Pop | Paired diagonals cutting corners, big sticker label |
| Traditional | Bandhani Border | Dot-tie pattern, rani and marigold on indigo |
| Mirror | Aaina | Circular mirror dots with edge glint |
| Lights | Festival Lights | String-light dots along the top (static in export) |
| Retro | Digicam | Viewfinder brackets, REC dot, timestamp |
| Premium | Editorial Night | Cream paper margin, small caption, nine-dot row |

- **Spec:** SVG, three aspect ratios (9:16, 4:5, 1:1), at least 80% centre safe zone, ≤6KB each, colours as CSS variables.
- **Launch with three:** Thin Line, Dandiya Pop, Bandhani Border.
- **Tonight's Frame:** build the nine nightly frames as recolours of those three base templates, one dropping each night. Nine bespoke frames in five days is not realistic. Say plainly that earlier frames stay available.

## H. Stickers

24 at launch, six groups of four:

| Group | Contents |
|---|---|
| Dandiya | Four dandiya-stick variations |
| Diya | Four flat lit diyas |
| Sparkle | Four sparkle and star shapes |
| Marigold | Four geometric marigold shapes |
| Pattern | Four pattern clusters (bandhani dots, rangoli seed) |
| Words and chips | "Garba o'clock," "Raat baaki hai," "Dandiya mode: ON," and a REC + date chip |

- Style: flat, 2–3 palette colours, 3px cream die-cut outline, ±6° default tilt. No emoji, no deity imagery.
- One SVG sprite under 30KB.
- Tap to place at centre. Drag, pinch and rotate via Pointer Events. Selecting one shows delete and bring-to-front. Cap at 8.

## I. Editor

- **Layout:** bottom sheet on mobile, right panel on desktop. Tabs: Looks | Frames | Stickers | Text.
- **Pinned top:** undo, redo, reset.
- **Behind "More":** brightness, contrast, saturation, crop.
- **Pinned bottom:** Download (marigold) and Send to group.
- **Defaults:** edits apply to the whole strip, tapping one slot targets a single photo, and hold-to-compare works everywhere.
- Editing is optional: the result screen already has Download live.

## J. Photo output

All exports render on canvas (`toBlob`) at 1080×1920 (Story), 1080×1350 (4:5) and 1080×1080.

| Layout | Phase | Notes |
|---|---|---|
| Classic | P0 | 3–4 vertical frames, arch-top header |
| Festival | P1 | Bandhani border, Night label |
| Digicam | P1 | Real timestamp, REC dot |
| Editorial | P2 | One large shot plus two small |
| Garba Ring | P2 | Circular crops around a ring, 1:1, made for groups |

- Every strip's footer (wordmark, short URL, nine dots with N lit) is part of the layout, not a slapped-on watermark.
- Share with `navigator.share({files})` and a download fallback. If download fails: shake, then "Try again."
- Get a short custom domain before the event, since that URL is printed on every shared strip.

## K. Gallery ("Your roll")

- Device-local via IndexedDB, labelled "Saved on this device." Do not fake a public wall.
- Polaroid-style tiles tilted ±2°, two columns on mobile and masonry on desktop. Filter by night and format, sort by date, plus view, download, share and delete.
- **Empty state:** "Nothing here yet. The booth's right there," with a Take photo button.
- A real opt-in event wall (Supabase Storage, per-photo consent, moderation) is P3.

## L. Mobile UX

- Camera fills the screen with safe-area insets. Targets are ≥48px.
- Shutter, rails and editor sheet all sit in the bottom thumb zone. No typing anywhere in the capture path.
- Group mode, rapid slot retakes and Next group are all one tap.

## M. Desktop UX

- Three columns: mode rail, centred 4:3 viewfinder, right panel with the live strip and look/frame grids.
- Shortcuts: Space shoots, 1–8 pick looks, ←/→ change frame, R retakes, D downloads.
- The editor becomes a workspace: large canvas centre, tabs right, undo/redo top.

## N. Motion

- **Durations:** press 90ms, UI 160ms, reveal 280ms, strip assemble 480ms, ambient ≥6s.
- **Easings:** snap `cubic-bezier(.2,.9,.2,1)` for entrances, circ `cubic-bezier(.65,0,.35,1)` for ring and wipes.
- **Rules:**
  - Transform and opacity only.
  - Ambient motion is limited to the hero loop and the idle shutter shimmer, and it pauses off-screen or in a hidden tab.
  - The ring is the only recurring motif, so there is no particle confetti elsewhere.

## O. Microinteractions

| Trigger | Response |
|---|---|
| Button hover / press | Arrow nudge; scale 0.97 in 90ms |
| Look selected | Ring pulse, 120ms crossfade |
| Frame selected | Snaps in with 1.03→1 scale, 160ms |
| Sticker placed | Drops with a 120ms squash |
| Capture | Sequence in E |
| Download | Button becomes a progress ring, then a check; failure shakes and offers Retry |
| Save | Toast with thumbnail |
| Share | Native sheet; fallback "Copy image" |
| Loading | Ring chase |
| Error | Icon plus text, never colour alone |
| Success | Petal burst ≤600ms |

## Copy bank

| Where | Copy |
|---|---|
| Hero CTA | Take photo |
| Camera idle | Ready when you are |
| Group tip | Everyone in? Squeeze closer |
| After a shot | Got it |
| Strip done | That's a strip |
| Processing | Printing your strip… |
| Look card | "Louder colour, glowing edges" (Garba) |
| Editor tab | Stick something on it |
| Download success | Saved. Go post it |
| Download fail | That didn't go through. Try again? |
| Share button | Send to the group |
| Permission denied | Camera's blocked. Fix takes 10 seconds |
| No camera | No camera here. Upload a photo and dress it up |
| In-app browser | This browser hides your camera. Open in Chrome or Safari |
| Offline | No signal. Your strip's still here |
| Empty roll | Nothing here yet. The booth's right there |

## P. Accessibility

- Contrast tokens as in C. Rani, and cream on rani, only for large bold text. Secondary buttons use cream on night-700 with a rani border.
- Focus: 3px cream outline plus a 2px night offset ring on `:focus-visible`.
- Space or Enter fires the shutter. Every control is keyboard reachable. Icon buttons have labels.
- The countdown uses `aria-live="assertive"` ("3, 2, 1, captured").
- Reduced motion: numeric countdown only, and the flash becomes a 120ms soft fade at ≤50%.
- Add a "Reduce flash" toggle for photosensitive users and keep the flash a single brief pulse.
- Targets ≥48px. Layout holds at 200% zoom. Errors are never colour-only.

## Q. Performance

- **Budgets:** landing ≤250KB transferred including fonts, ≤40KB gzipped JS. Booth JS ≤90KB gzipped. Aim for LCP under 2s on a mid-range Android on 4G.
- **Keep it lean:** no video, no libraries (petals are DOM nodes), art is all SVG, frames lazy-loaded, no `backdrop-filter`.
- **Fonts:** two files maximum, preloaded, Latin subset.
- **Sensitive spots:**
  - The Garba "trail" look (live canvas).
  - Per-frame filter rails (use frozen thumbnails instead).
  - Ambient animation (pause it).

## R. Frontend implementation

**Assumed stack:** static HTML/CSS/vanilla JS, Supabase auth, Vercel. Verify against the repo.

- **Tokens:** `tokens.css` holds all colour, type, radius, shadow, glow, space, duration and easing variables, scoped under `[data-theme="navaratri"]`. Keep the old Y2K look as another theme. A starter is in the appendix.
- **Routing:** `/` becomes the new landing and the CTA goes to `/booth` with no auth gate. Supabase auth only guards "save to account." The dashboard becomes "Your roll."
- **Modules:**
  - `camera.js`: stream lifecycle, permission states, flip, in-app-browser detection, `track.stop()` on page hide.
  - `capture.js`: state machine on a `data-state` attribute (idle → armed → counting → flash → reveal), with CSS doing the visuals.
  - `compose.js`: canvas strip renderer.
  - `looks.js`: looks as data (id, name, CSS filter, overlay, blend).
  - `frames/*.svg` and a sticker sprite.
- **Filter parity:** use CSS filter for live preview, but export with blend-mode overlays. Test canvas `ctx.filter` on your target iPhones before relying on it.
- **Sharing:** Web Share with files works on iOS Safari and Android Chrome. Provide a download fallback. Haptics (`navigator.vibrate`) are Android only.
- **Metrics:** log anonymous events (`cta_click`, `camera_granted`, `first_shutter`, `strip_done`, `share_or_download`), no personal data. Without these you cannot tell which P0 changes worked.
- **Privacy:** before printing any privacy line, confirm nothing uploads photos.
- **Test matrix:** iOS Safari, Android Chrome, WhatsApp and Instagram in-app browsers, 4× CPU throttle, Lighthouse mobile ≥90.

### Five-day cut (today is Tue 6 Oct; night one is Sun 11 Oct)

| When | Ship |
|---|---|
| Tue 6 – Wed 7 Oct | Tokens and theme scope, guest route, camera state machine, permission and error states |
| Thu 8 Oct | Capture sequence, 3 frames, 4 looks |
| Fri 9 Oct | Strip export and share, hero, link preview, short domain |
| Sat 10 Oct | Device testing, performance and accessibility pass, ship |
| Sun 11 – Mon 19 Oct | Drip one frame per night, then P1 items |

If your event is later, stretch the schedule. The order stays the same.

## Ruthless critique

- **Template risk:** the hero is illustrated, so it can still read as a template. Shoot six to eight consented photos with friends before launch and swap them in.
- **Signature risk:** the Ring becomes a gimmick if it slows capture. Keep the countdown ≤2.4s and cancellable.
- **Scope:** nine bespoke frames in five days will not happen, hence the recolour plan.
- **Auth coupling:** guest mode may be harder than it looks if the camera page assumes a logged-in user. Check that first.
- **iOS parity:** the preview and export can drift if filters rely on `ctx.filter`.
- **Logo test:** with the wordmark removed, the arch booth, marigold-only action, the Ring and the nine-dot footer still identify it. That passes.

## S. Priority matrix

Ranked by the 40-point hierarchy in the brief, with ties broken by CTA impact, then feasibility before 11 October. The A–J scoring is folded into the ranking rather than a ten-column grid.

| Priority | Feature / Change | Why It Matters | Primary Goal | Visual FOMO | CTA Impact | Technical Complexity |
|---|---|---|---|---|---|---|
| P0 | Guest mode: CTA goes straight to camera, account only after first download | Largest friction between "what's this" and first photo | Conversion | Low | High | Medium |
| P0 | One-screen hero with booth loop, dominant marigold CTA, sticky mobile CTA | Understood in 3 seconds | Understanding | High | High | Low |
| P0 | Camera rebuild: full-bleed, big shutter, thumb-zone controls, timer, Solo/Group | Core product | Capture speed | Med | High | Medium |
| P0 | Capture sequence: Ring 3·2·1, flash, auto 4-shot strip, per-slot retake | Satisfying, fast, group-friendly | Satisfaction | High | High | Medium |
| P0 | Permission, in-app-browser and error states, upload fallback | Stops dead ends at the camera gate | Reliability | Low | High | Low |
| P0 | Tokens plus Navaratri theme scope | Everything depends on it; keeps old theme swappable | Foundation | Med | Low | Low |
| P0 | Classic strip export (9:16, 4:5), footer, Web Share, download with retry | The output is the product and the ad | Sharing | High | Low | Medium |
| P0 | Launch content: 3 frames, 4 looks | Personal enough, small enough to ship | Personalisation | High | Low | Medium |
| P0 | Accessibility baseline | Cheap now, costly later | Usability | None | Low | Low |
| P0 | Performance budget | Slow loses mid-range phones | Reliability | None | Med | Low |
| P1 | Navaratri date logic: countdown, "Night N of 9," Tonight's Frame drip | Real FOMO plus a reason to return | Retention | High | Med | Low |
| P1 | Link-preview image and short domain on strip footer | First impression in chats; every shared strip markets you | Acquisition | Med | Med | Low |
| P1 | Low-light assist: screen-fill light, brightness lift | Event lighting is the enemy of good photos | Photo quality | Low | Med | Medium |
| P1 | Funnel events | Shows which P0 changes worked | Measurement | None | None | Low |
| P1 | Editor v1: sheet tabs, hold-to-compare, undo/redo, reset | Reward after capture | Satisfaction | Low | Low | Medium |
| P1 | 24 stickers with drag/pinch/rotate | Personalisation, share-worthiness | Engagement | Med | Low | Medium |
| P1 | Full set: 8 looks, 6 frames, Festival and Digicam strips | Variety, Navaratri identity | Identity | High | Low | Medium |
| P1 | Desktop layout: rail, side panel, shortcuts | Real desktop workspace | Usability | Low | Low | Medium |
| P2 | Your roll (device-local) | Gives the dashboard a purpose | Retention | Low | Low | Medium |
| P2 | Post-download account prompt and roll sync | Ask after value is delivered | Retention | None | None | Low |
| P2 | Iris-wipe reveal and petal burst | Reward moment, signature polish | Delight | Med | Low | Low |
| P2 | Garba Ring 1:1 and Editorial layouts | Group-first signature output | Sharing | High | Low | Medium |
| P2 | Text tool and adjust sliders under "More" | Completeness without clutter | Editing | Low | Low | Low |
| P3 | Cursor-reactive hero light, parallax | Desktop-only delight | Delight | Low | Low | Low |
| P3 | Sound (shutter, soft dhol tick) with mute; Android haptics | Satisfying, but venues are loud | Delight | Low | Low | Low |
| P3 | Day-colour theming per night | Nice rhythm; verify the colour list first | Retention | Med | None | Low |
| P3 | Opt-in public event wall | Real social proof, only if built for real | Social | High | Low | High |
| P4 | Garba "trail" look (frame blending) | Cool, but live canvas cost | Experiment | Med | None | High |
| P4 | Gujarati/Devanagari script accents | Authentic flavour; font weight and review needed | Identity | Low | None | Medium |

## Next steps

1. Either build the landing hero and booth as a working prototype, or write `tokens.css` and the capture state machine against the real repo (share the camera, capture and download files).
2. Check how auth gates the camera page, since guest mode (P0 #1) depends on it.
3. Shoot six to eight consented example photos before launch.
4. Pick the short domain and confirm the Navaratri dates your event follows.

---

## Appendix: `tokens.css` starter

```css
:root[data-theme="navaratri"] {
  /* colour */
  --night-900: #140F2B;
  --night-800: #1E1740;
  --night-700: #2B2160;
  --cream: #FFF3DC;
  --cream-dim: #CFC3E6;
  --marigold: #FFB400;       /* action only */
  --on-marigold: #1B1033;
  --rani: #E5197A;           /* large text, icons, borders only */
  --vermilion: #FF4B2B;
  --saffron: #FF8A1F;
  --purple: #5B2A9E;
  --gold-line: rgba(231, 182, 92, .32);

  /* gradients (two only) */
  --grad-dusk: linear-gradient(180deg, #140F2B 0%, #2B1459 55%, #5B1750 100%);
  --grad-flame: linear-gradient(135deg, #FF4B2B, #FF8A1F 55%, #FFB400);

  /* type */
  --font-display: "Bricolage Grotesque", system-ui, sans-serif;
  --font-ui: "Bricolage Grotesque", system-ui, sans-serif;
  --font-meta: "DM Mono", ui-monospace, monospace;
  --fs-display: clamp(56px, 14vw, 88px);
  --fs-h2: 28px;
  --fs-body: 17px;
  --fs-meta: 12px;

  /* shape */
  --r-chip: 999px;
  --r-card: 20px;
  --r-sheet: 28px;
  --r-arch: 999px 999px 24px 24px;

  /* space */
  --s-1: 4px;  --s-2: 8px;  --s-3: 12px; --s-4: 16px;
  --s-5: 24px; --s-6: 32px; --s-7: 48px;

  /* shadow and glow */
  --shadow-1: 0 4px 16px rgba(10, 6, 28, .45);
  --shadow-2: 0 12px 40px rgba(10, 6, 28, .6);
  --glow-action: 0 0 0 1px rgba(255, 180, 0, .55), 0 8px 32px rgba(255, 180, 0, .35);

  /* motion */
  --dur-press: 90ms;
  --dur-ui: 160ms;
  --dur-reveal: 280ms;
  --dur-strip: 480ms;
  --dur-ambient: 6s;
  --ease-snap: cubic-bezier(.2, .9, .2, 1);
  --ease-circ: cubic-bezier(.65, 0, .35, 1);

  /* component states */
  --tap-min: 48px;
  --press-scale: .97;
  --disabled-opacity: .45;
  --focus-ring: 0 0 0 2px var(--night-900), 0 0 0 5px var(--cream);
}

/* Ambient motion off under reduced motion; components handle the
   flash and countdown fallbacks described in section P. */
@media (prefers-reduced-motion: reduce) {
  :root[data-theme="navaratri"] { --dur-ambient: 0s; }
}
```
