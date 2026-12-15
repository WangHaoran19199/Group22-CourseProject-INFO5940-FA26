// Stable integer mixing keeps every five-second draw independent of call order.
function draw(seed: number, key: string) {
  let x = seed ^ 0x811c9dc5;
  for (let i = 0; i < key.length; i++) x = Math.imul(x ^ key.charCodeAt(i), 16777619);
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}
export const pace = (seed: number, id: string, interval: number) =>
  10 * (0.96 + 0.08 * draw(seed, `pace:${interval}:${id}`) / 4294967296);

export const tieOrder = (seed: number, a: string, b: string) =>
  draw(seed, 'tie:' + a) - draw(seed, 'tie:' + b) || (a < b ? -1 : a > b ? 1 : 0);
