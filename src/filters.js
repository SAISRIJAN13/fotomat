/* EMBER — filter pipeline (8 approved filters).
 * Live preview: CSS filter string on <video>/<canvas> (cheap).
 * Composition: same math as pixel shader so What You See Is What You Get (D6).
 */

export const FILTERS = [
  { id: 'grunge', name: 'Grunge' },
  { id: 'vhs',    name: 'VHS' },
  { id: 'bw',     name: 'B&W' },
  { id: 'sepia',  name: 'Sepia' },
  { id: 'fade',   name: 'Fade' },
  { id: 'invert', name: 'Invert' },
  { id: 'chrome', name: 'Chrome' },
  { id: 'vintage',name: 'Vintage' },
];

const P = {
  grunge: { contrast: 0.95, sat: 1.3,    gray: 0.6,  sepia: 0 },
  vhs:    { contrast: 1.3,  sat: 1.8,    hue: -10,   gray: 0.05, sepia: 0.05, blur: 0.3, grain: 0.35 },
  bw:     { gray: 1 },
  sepia:  { sepia: 0.8,     contrast: 1.02,           // + warm tint (falls in sepia range)
            tint: [1.04, 0.97, 0.88] },
  fade:   { contrast: 1.15, sat: 0.85,   brightness: 0.7 },
  invert: { invert: 1 },
  chrome: { contrast: 1.1,  sat: 1.5 },
  vintage:{ contrast: 1.05, sat: 0.95,   brightness: 1.2, sepia: 0.4,
            tint: [1.03, 0.96, 0.9], vignette: 0.12 },
};

/** CSS filter string for live preview. Order matters: shoot → grade. */
export function cssFilter(id) {
  const p = P[id] || {};
  const parts = [];
  if (p.contrast) parts.push(`contrast(${p.contrast})`);
  if (p.brightness) parts.push(`brightness(${p.brightness})`);
  if (p.sat) parts.push(`saturate(${p.sat})`);
  if (p.hue) parts.push(`hue-rotate(${p.hue}deg)`);
  if (p.gray) parts.push(`grayscale(${p.gray})`);
  if (p.sepia) parts.push(`sepia(${p.sepia})`);
  if (p.invert) parts.push(`invert(${p.invert})`);
  if (p.blur) parts.push(`blur(${p.blur}px)`);
  return parts.length ? parts.join(' ') : 'none';
}

/* pixel shader — applies the same params per channel, plus grain/vignette
 * that CSS cannot cheaply fake. Photos enter as a 480×480 face crop. */
export function applyFilter(ctx, img, id) {
  // copy through a scratch layer: drawing a canvas onto *itself* wipes the
  // target in some Chromes (empirically returns an empty bitmap)
  const target = ctx.canvas;
  const tmp = document.createElement('canvas');
  tmp.width = target.width; tmp.height = target.height;
  const tctx = tmp.getContext('2d');
  tctx.drawImage(img, 0, 0, tmp.width, tmp.height);
  ctx.clearRect(0, 0, target.width, target.height);
  ctx.drawImage(tmp, 0, 0, target.width, target.height);
  const p = P[id] || {};
  if (!id || id === 'none') return;

  const w = ctx.canvas.width, h = ctx.canvas.height;
  const data = ctx.getImageData(0, 0, w, h);
  const d = data.data, n = d.length;

  for (let i = 0; i < n; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];

    // contrast around 128
    if (p.contrast) {
      const f = (259 * (p.contrast * 100 + 255)) / (255 * (259 - (p.contrast * 100 + 255)));
      r = f * (r - 128) + 128; g = f * (g - 128) + 128; b = f * (b - 128) + 128;
    }
    if (p.brightness) { r *= p.brightness; g *= p.brightness; b *= p.brightness; }

    // saturation (luminance-weighted)
    if (p.sat) {
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = lum + (r - lum) * p.sat; g = lum + (g - lum) * p.sat; b = lum + (b - lum) * p.sat;
    }
    if (p.hue) { // CSS hue-rotate matrix (spec)
      const rad = (p.hue * Math.PI) / 180, c = Math.cos(rad), s = Math.sin(rad);
      const m00 = 0.213 + c * 0.787 - s * 0.213, m01 = 0.715 - c * 0.715 - s * 0.715, m02 = 0.072 - c * 0.072 + s * 0.928;
      const m10 = 0.213 - c * 0.213 + s * 0.143, m11 = 0.715 + c * 0.285 + s * 0.140, m12 = 0.072 - c * 0.072 - s * 0.283;
      const m20 = 0.213 - c * 0.213 - s * 0.787, m21 = 0.715 - c * 0.715 + s * 0.715, m22 = 0.072 + c * 0.928 + s * 0.072;
      const rr = r, gg = g, bb = b;
      r = rr * m00 + gg * m01 + bb * m02;
      g = rr * m10 + gg * m11 + bb * m12;
      b = rr * m20 + gg * m21 + bb * m22;
    }
    if (p.gray) { const l = 0.2126 * r + 0.7152 * g + 0.0722 * b; r = g = b = l; }
    if (p.sepia) {
      r = r * (1 - p.sepia) + (r * 0.393 + g * 0.769 + b * 0.189) * p.sepia;
      g = g * (1 - p.sepia) + (r * 0.349 + g * 0.686 + b * 0.168) * p.sepia;
      b = b * (1 - p.sepia) + (r * 0.272 + g * 0.534 + b * 0.131) * p.sepia;
    }
    if (p.invert) { r = 255 - r; g = 255 - g; b = 255 - b; }
    if (p.tint) { r *= p.tint[0]; g *= p.tint[1]; b *= p.tint[2]; }

    d[i] = clamp255(r); d[i + 1] = clamp255(g); d[i + 2] = clamp255(b);
  }

  // vignette + grain (per-canvas, applied on the whole frame)
  const cx = w / 2, cy = h / 2, maxD = Math.hypot(cx, cy);
  const grainA = p.grain || 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const dist = Math.hypot(x - cx, y - cy) / maxD;
      const vig = 1 - dist * dist * (p.vignette || 0);
      const gr = grainA ? (Math.random() * 2 - 1) * grainA * 26 : 0;
      d[i] = clamp255(d[i] * vig + gr);
      d[i + 1] = clamp255(d[i + 1] * vig + gr);
      d[i + 2] = clamp255(d[i + 2] * vig + gr);
    }
  }
  ctx.putImageData(data, 0, 0);
}

function clamp255(v) { return v < 0 ? 0 : v > 255 ? 255 : v | 0; }

/** cover-crop `img` to a square 480×480, grade it, cache per (id, source) */
const cropCache = new Map();
export function getFilteredFaceCrop(img, id) {
  const key = `${id}|${img.src}`;
  let c = cropCache.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = 480; c.height = 480;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, 480, 480);
    if (id && id !== 'none') applyFilter(ctx, c, id);
    cropCache.set(key, c);
  }
  return c;
}