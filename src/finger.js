// A picture's fingerprint: a small grid of light and dark, the same for the same card in any file type.
export function fingerprint(c, W = 96, H = 63) {
  const s = document.createElement('canvas'); s.width = W * 4; s.height = H * 4; const g = s.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, s.width, s.height); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, s.width, s.height);
  const d = g.getImageData(0, 0, s.width, s.height).data, m = new Float32Array(W * H); for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) { const i = (y * s.width + x) * 4; m[(y >> 2) * W + (x >> 2)] += (d[i] + d[i + 1] + d[i + 2]) / 48; }
  let o = '', v = 0; for (let i = 0; i < m.length; i++) { v = v << 1 | (m[i] < 205 ? 1 : 0); if (i % 4 === 3) { o += v.toString(16); v = 0; } } return o;
}
