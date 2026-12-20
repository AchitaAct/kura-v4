import type { GlassOptics } from '@/components/liquid-glass';
import type { GlassStyleMode } from '@/types/kura';

/**
 * True WebGL2 Liquid Glass Bezel Optics calibrated to iyinchao/liquid-glass-studio
 * (RI 1.40, Dispersion 7.00, Light Intensity 90%, Opposite Side 80%, Dark Edge,
 * Crystal center with bent chromatic bezel) & bilalgursen/liquid-glass bezel mode.
 */
export function getKuraGlassOptics(params: {
  dark: boolean;
  glassTint: number;
  glassStyle: GlassStyleMode;
  glassRefraction: number;
  glassDispersion: number;
}): {
  tint: number;
  blur: number;
  optics: GlassOptics;
} {
  const { dark, glassTint, glassStyle, glassRefraction, glassDispersion } = params;
  const norm = Math.max(0, Math.min(1, glassTint / 100));
  const isCrystal = glassStyle === 'crystal';

  // Crystal mode keeps the center sharp & refractive like liquid-glass.yinchao.dev;
  // Frosted mode adds smooth iOS 27 frost over the bent bezel.
  const tint = isCrystal
    ? dark
      ? 0.14 + norm * 0.24
      : 0.24 + norm * 0.30
    : dark
      ? 0.36 + norm * 0.32
      : 0.50 + norm * 0.32;

  const blur = isCrystal
    ? Math.round((0.35 + norm * 1.45) * 10) / 10
    : Math.round((3.0 + norm * 5.5) * 10) / 10;

  const refraction = Math.max(0.4, Math.min(3.0, glassRefraction / 100));
  const dispersion = Math.max(0, Math.min(1.5, glassDispersion / 100));

  const optics: GlassOptics = {
    bendMode: 'bezel',
    bendDepth: isCrystal ? 0.30 : 0.24,
    refraction,
    dispersion,
    zoom: isCrystal ? 1.03 : 1.01,
    rimShine: dark ? 0.88 : 0.72,
    light: 1.0,
    rim: dark ? 1.25 : 1.05,
    rimWidth: 1.15,
    bevel: 1.1,
    fresnel: dark ? 1.2 : 0.95,
    inner: 0.9,
    reflection: dark ? 0.9 : 0.75,
    caustic: 0.8,
    mirror: 1.0,
    cursorLight: true,
    tintColor: dark ? '#10131c' : '#ffffff',
    borderColor: dark ? '#ffffff' : '#ffffff',
    borderAlpha: dark ? 0.34 : 0.78,
    borderWidth: 1,
    outlineColor: dark ? '#000000' : '#0f172a',
    outlineAlpha: dark ? 0.55 : 0.10,
    outlineWidth: 1,
    saturation: dark ? 1.55 : 1.38,
    clearBlur: isCrystal ? 0.15 : 0.45,
    clearBlurEdge: isCrystal ? 1.9 : 2.4,
    frostMix: isCrystal ? 0.38 + norm * 0.3 : 0.82 + norm * 0.16,
    frostEdge: 1.2,
    shadow: 1.0,
    shadowSoftness: 1.15,
    shadowOffset: 0.9,
    shadowFlush: true,
  };

  return { tint, blur, optics };
}

/**
 * Extract #tags from transaction description text.
 */
export function extractTags(text: string): string[] {
  const matches = text.match(/#[^\s#]+/g);
  return matches ? Array.from(new Set(matches.map((m) => m.toLowerCase()))) : [];
}
