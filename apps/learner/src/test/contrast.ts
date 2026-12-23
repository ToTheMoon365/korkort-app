// The contrast of two colours as WCAG 2.2 measures it (SWR-APP-075), for the
// tests of the colour tokens and of the colours of the parts, and the colour
// that a translucent one gives on a solid one.

/** The relative luminance of an sRGB colour such as #29588e, as WCAG 2.2 defines it. */
function luminance(colour: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = Number.parseInt(colour.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0);
}

/** The contrast ratio of two colours, from 1 to 21. */
export function contrast(first: string, second: string): number {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
}

/** What a colour such as rgba(30, 42, 59, 0.5) looks like on a solid colour such as #ffffff. */
export function over(translucent: string, solid: string): string {
  const [red = 0, green = 0, blue = 0, alpha = 1] = (translucent.match(/[\d.]+/gu) ?? []).map(
    Number,
  );
  const channels = [red, green, blue].map((channel, index) => {
    const under = Number.parseInt(solid.slice(1 + 2 * index, 3 + 2 * index), 16);
    return Math.round(alpha * channel + (1 - alpha) * under);
  });
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}
