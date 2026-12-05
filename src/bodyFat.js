// Rumus US Navy. Semua input dalam cm. Hasil dalam persen.
// Ini estimasi kasar, paling berguna buat lihat TREN, bukan angka absolut.
export function navyBodyFat({ sex, height, neck, waist, hip }) {
  const log10 = (x) => Math.log(x) / Math.LN10;
  let bf;
  if (sex === 'female') {
    if (!hip || waist + hip - neck <= 0) return null;
    bf = 495 / (1.29579 - 0.35004 * log10(waist + hip - neck) + 0.221 * log10(height)) - 450;
  } else {
    if (waist - neck <= 0) return null;
    bf = 495 / (1.0324 - 0.19077 * log10(waist - neck) + 0.15456 * log10(height)) - 450;
  }
  if (!isFinite(bf) || bf < 2 || bf > 60) return null;
  return Math.round(bf * 10) / 10;
}

// Rata-rata BB 7 entri terakhir (mengurangi noise harian)
export function movingAvg(entries, n = 7) {
  const vals = entries.slice(0, n).map((e) => e.weight);
  if (!vals.length) return null;
  return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
}
