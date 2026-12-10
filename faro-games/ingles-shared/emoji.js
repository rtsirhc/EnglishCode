// Local Twemoji artwork (CC-BY 4.0, https://github.com/jdecked/twemoji). Files live in ./twemoji/.
export function emojiCode(ch) {
  const points = Array.from(ch).map(c => c.codePointAt(0).toString(16));
  return (points.includes('200d') ? points : points.filter(p => p !== 'fe0f')).join('-');
}
const base = new URL('./twemoji/', import.meta.url).href;
export const emojiURL = ch => base + emojiCode(ch) + '.svg';

// One emoji as an SVG <image>, centred on (x, y).
export function emojiImage(ch, x, y, size, { rot = 0, flip = false, opacity = 1 } = {}) {
  const t = [`translate(${x} ${y})`];
  if (rot) t.push(`rotate(${rot})`);
  if (flip) t.push('scale(-1 1)');
  return `<image href="${emojiURL(ch)}" x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}" transform="${t.join(' ')}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
}
