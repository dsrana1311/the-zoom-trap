/* ==========================================================================
   Diffraction blur for extended scenes (the Moon, the plaque).

   The stars are rendered by summing Airy patterns directly. An arbitrary
   image can't be — so we go through Fourier space instead, using the fact
   that convolving with the Airy PSF is exactly multiplication by the
   diffraction-limited circular-aperture OTF, which is analytic:

       MTF(f) = (2/π) · ( acos(ρ) − ρ·sqrt(1 − ρ²) ),   ρ = f / f_c
       f_c    = D / λ   (spatial-frequency cutoff, cycles per radian)

   Same aperture, same wavelength, same physics — one model, two routes.
   check-physics.mjs verifies this path reproduces the Airy pattern of
   optics.js to sub-percent accuracy.

   Note: the FFT convolution is circular (the frame wraps). For this scene —
   a vignetted eyepiece view whose blur either fits comfortably or swamps
   the whole frame — wraparound is visually harmless and physically moot.
   ========================================================================== */

/* Iterative in-place radix-2 FFT. n must be a power of two. */
export function fft1d(re, im, n, inverse = false) {
  // bit reversal
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let t = re[i]; re[i] = re[j]; re[j] = t;
      t = im[i]; im[i] = im[j]; im[j] = t;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = ((inverse ? 1 : -1) * 2 * Math.PI) / len;
    const wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k, b = i + k + len / 2;
        const tr = re[b] * cr - im[b] * ci;
        const ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
        const ncr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr; cr = ncr;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
}

/* 2D FFT over an n×n grid (rows then columns), in place. */
export function fft2d(re, im, n, inverse = false) {
  const rowR = new Float64Array(n), rowI = new Float64Array(n);
  for (let y = 0; y < n; y++) {
    const off = y * n;
    for (let x = 0; x < n; x++) { rowR[x] = re[off + x]; rowI[x] = im[off + x]; }
    fft1d(rowR, rowI, n, inverse);
    for (let x = 0; x < n; x++) { re[off + x] = rowR[x]; im[off + x] = rowI[x]; }
  }
  for (let x = 0; x < n; x++) {
    for (let y = 0; y < n; y++) { rowR[y] = re[y * n + x]; rowI[y] = im[y * n + x]; }
    fft1d(rowR, rowI, n, inverse);
    for (let y = 0; y < n; y++) { re[y * n + x] = rowR[y]; im[y * n + x] = rowI[y]; }
  }
}

/* MTF of a diffraction-limited circular aperture at frequency ratio ρ = f/f_c. */
export function circularMTF(rho) {
  if (rho >= 1) return 0;
  if (rho <= 0) return 1;
  return (2 / Math.PI) * (Math.acos(rho) - rho * Math.sqrt(1 - rho * rho));
}

/* Blur an n×n intensity field (Float32/64Array, row-major) as seen through
   an aperture of diameter D (m) at wavelength lambda (m), where each pixel
   spans radPerPx radians on the sky. Returns a new Float64Array. */
export function diffractionBlur(field, n, radPerPx, lambda, D) {
  const re = new Float64Array(field);
  const im = new Float64Array(n * n);
  fft2d(re, im, n, false);

  const fc = D / lambda;               // cutoff, cycles per radian
  const df = 1 / (n * radPerPx);       // frequency step per FFT bin
  for (let y = 0; y < n; y++) {
    const ky = y <= n / 2 ? y : y - n;
    for (let x = 0; x < n; x++) {
      const kx = x <= n / 2 ? x : x - n;
      const m = circularMTF((Math.hypot(kx, ky) * df) / fc);
      const i = y * n + x;
      re[i] *= m; im[i] *= m;
    }
  }

  fft2d(re, im, n, true);
  for (let i = 0; i < re.length; i++) if (re[i] < 0) re[i] = 0;
  return re;
}
