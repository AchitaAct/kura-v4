import type { GlassOptics } from '@/components/liquid-glass';

/**
 * Calibrated Liquid Glass optical profile inspired by iyinchao/liquid-glass-studio
 * (Refractive Index 1.40, subtle dark edge, crisp specular rim, vivid backdrop saturation)
 * mapped cleanly onto bilalgursen/liquid-glass WebGL2 GlassOptics.
 */
export function getKuraGlassOptics(dark: boolean, glassTint: number): {
  tint: number;
  blur: number;
  optics: GlassOptics;
} {
  const norm = Math.max(0, Math.min(1, glassTint / 100));
  const tint = dark ? 0.34 + norm * 0.38 : 0.48 + norm * 0.36;
  const blur = Math.round((2 + norm * 8) * 10) / 10;

  const optics: GlassOptics = {
    tintColor: dark ? '#1a1512' : '#fffcf8',
    borderColor: dark ? '#ffe6c8' : '#ffffff',
    borderAlpha: dark ? 0.22 : 0.68,
    borderWidth: 1,
    outlineColor: dark ? '#000000' : '#1a130f',
    outlineAlpha: dark ? 0.42 : 0.08,
    outlineWidth: 1,
    refraction: 1.4,
    saturation: dark ? 1.25 : 1.18,
    frostMix: 0.72 + norm * 0.24,
    frostEdge: 1.15,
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
