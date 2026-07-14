/* ==========================================================================
   Optics core — the single model behind everything on screen.

   The sky image, the intensity cross-section, and the lab data all read
   from the same Airy-pattern math in this file. If the learner measures a
   slope of ~1.2 in Act III, it is because this model is honest, not
   because anything is fitted to look right.

   Model: each star renders as a true Airy pattern
       I(θ) = (2 · J1(u) / u)²,   u = π · D · θ / λ
   whose first dark ring falls at u = 3.8317…, i.e. θ = 1.2197 λ/D.
   Two stars are the incoherent sum of two such patterns.
   ========================================================================== */

export const RAD_TO_ARCSEC = 206264.80624709636;
export const ARCSEC_TO_RAD = 1 / RAD_TO_ARCSEC;
export const RAYLEIGH = 1.2196698912665045; // first zero of J1(πx)/x, ≈1.22

/* --- Bessel J1, Abramowitz & Stegun 9.4.4 / 9.4.6 (|err| < 1.3e-8) ------ */
export function besselJ1(x) {
  const ax = Math.abs(x);
  let y, ans;
  if (ax < 8.0) {
    y = x * x;
    const p1 = x * (72362614232.0 + y * (-7895059235.0 + y * (242396853.1 +
      y * (-2972611.439 + y * (15704.48260 + y * -30.16036606)))));
    const p2 = 144725228442.0 + y * (2300535178.0 + y * (18583304.74 +
      y * (99447.43394 + y * (376.9991397 + y))));
    ans = p1 / p2;
  } else {
    const z = 8.0 / ax;
    y = z * z;
    const xx = ax - 2.356194491; // 3π/4
    const p1 = 1.0 + y * (0.183105e-2 + y * (-0.3516396496e-4 +
      y * (0.2457520174e-5 + y * -0.240337019e-6)));
    const p2 = 0.04687499995 + y * (-0.2002690873e-3 +
      y * (0.8449199096e-5 + y * (-0.88228987e-6 + y * 0.105787412e-6)));
    ans = Math.sqrt(0.636619772 / ax) * (Math.cos(xx) * p1 - z * Math.sin(xx) * p2);
    if (x < 0.0) ans = -ans;
  }
  return ans;
}

/* Airy intensity for dimensionless u = πDθ/λ; peak normalized to 1. */
export function airyU(u) {
  if (Math.abs(u) < 1e-6) return 1.0;
  const t = (2 * besselJ1(u)) / u;
  return t * t;
}

/* Airy intensity at angle theta (radians) for aperture D (m), lambda (m). */
export function airy(theta, lambda, D) {
  return airyU((Math.PI * D * Math.abs(theta)) / lambda);
}

/* Diffraction limit θ_min = 1.22 λ/D, radians. */
export function thetaMinRad(lambda, D) {
  return (RAYLEIGH * lambda) / D;
}
export function thetaMinArcsec(lambda, D) {
  return thetaMinRad(lambda, D) * RAD_TO_ARCSEC;
}

/* --- Radial lookup table -------------------------------------------------
   The 2D image is rendered per-pixel from this 1D profile (the Airy
   pattern is radially symmetric), so a full frame costs two array reads
   per pixel instead of two Bessel evaluations. */
export function buildRadialLUT(lambda, D, maxThetaRad, n = 2048) {
  const lut = new Float32Array(n);
  const k = (Math.PI * D) / lambda;
  for (let i = 0; i < n; i++) {
    lut[i] = airyU(k * (i / (n - 1)) * maxThetaRad);
  }
  return lut;
}

export function sampleLUT(lut, thetaRad, maxThetaRad) {
  const t = Math.abs(thetaRad) / maxThetaRad;
  if (t >= 1) return 0;
  const f = t * (lut.length - 1);
  const i = Math.floor(f);
  const frac = f - i;
  return lut[i] * (1 - frac) + lut[i + 1] * frac;
}

/* --- Cross-section along the line joining the two stars ------------------
   The strip chart under the eyepiece is THIS — a 1D cut through the same
   two-Airy sum the image shows. Returned values are normalized so the
   brighter peak ≈ 1. */
export function crossSection(lambda, D, sepRad, halfWidthRad, n = 240) {
  const out = new Float32Array(n);
  let max = 0;
  for (let i = 0; i < n; i++) {
    const x = -halfWidthRad + (2 * halfWidthRad * i) / (n - 1);
    const v = airy(x - sepRad / 2, lambda, D) + airy(x + sepRad / 2, lambda, D);
    out[i] = v;
    if (v > max) max = v;
  }
  if (max > 0) for (let i = 0; i < n; i++) out[i] /= max;
  return out;
}

/* Valley depth: how far the midpoint dips below the peaks, 0..1.
   0 = single hump (no valley at all), 0.267 at exactly s = 1.22 λ/D. */
export function valleyDepth(lambda, D, sepRad) {
  const mid = 2 * airy(sepRad / 2, lambda, D);
  const peak = 1 + airy(sepRad, lambda, D);
  return Math.max(0, 1 - mid / peak);
}

/* --- Lab fit: least squares through the origin --------------------------- */
export function fitSlopeThroughOrigin(points) {
  // points: [{x, y}] with x = λ/D (rad), y = θ recorded (rad)
  let sxy = 0, sxx = 0;
  for (const p of points) { sxy += p.x * p.y; sxx += p.x * p.x; }
  return sxx > 0 ? sxy / sxx : 0;
}

/* --- Wavelength to display color -----------------------------------------
   Honest spectral rendering inside 400–700 nm (Bruton-style approximation);
   beyond that the UI switches to a labeled false-color treatment. */
export function isVisible(lambdaM) {
  const nm = lambdaM * 1e9;
  return nm >= 399.5 && nm <= 700.5; // half-nm tolerance absorbs float error
}

export function wavelengthToRGB(lambdaM) {
  const nm = lambdaM * 1e9;
  if (nm < 399.5 || nm > 700.5) return null; // caller falls back to false color
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = -(nm - 440) / 40; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
  else { r = 1; }
  // taper toward the gamut edges
  let f = 1;
  if (nm < 420) f = 0.55 + 0.45 * (nm - 400) / 20;
  else if (nm > 660) f = 0.55 + 0.45 * (700 - nm) / 40;
  const gamma = 0.8;
  return [
    Math.round(255 * Math.pow(r * f, gamma)),
    Math.round(255 * Math.pow(g * f, gamma)),
    Math.round(255 * Math.pow(b * f, gamma)),
  ];
}

/* False-color ramp for beyond-visible light: warm amber monochrome. */
export const FALSE_COLOR = [255, 179, 102];

/* --- Formatting ---------------------------------------------------------- */
export function formatAngleArcsec(arcsec, digits = 2) {
  if (arcsec >= 60) {
    const arcmin = arcsec / 60;
    return `${arcmin.toFixed(arcmin >= 10 ? 0 : 1)}′`;
  }
  if (arcsec >= 0.05) return `${arcsec.toFixed(arcsec >= 10 ? 1 : digits)}″`;
  if (arcsec >= 5e-5) return `${(arcsec * 1000).toFixed(1)} mas`;
  const uas = arcsec * 1e6;
  return `${uas >= 10 ? Math.round(uas) : uas >= 1 ? uas.toFixed(1) : uas.toFixed(2)} µas`;
}

export function formatWavelength(lambdaM) {
  const nm = lambdaM * 1e9;
  if (nm < 1000) return `${Math.round(nm)} nm`;
  if (nm < 1e6) return `${(nm / 1000).toPrecision(3)} µm`;
  if (nm < 1e9) return `${(nm / 1e6).toPrecision(3)} mm`;
  return `${(lambdaM * 100).toPrecision(3)} cm`;
}

export function formatAperture(D) {
  if (D < 1) return `${Math.round(D * 1000)} mm`;
  return `${D.toPrecision(D < 10 ? 2 : 3)} m`;
}

/* Band name for the extended wavelength slider. */
export function bandName(lambdaM) {
  const nm = lambdaM * 1e9;
  if (nm < 400) return 'ultraviolet';
  if (nm <= 700) return 'visible';
  if (nm <= 2.5e4) return 'near-infrared';
  if (nm <= 1e6) return 'infrared';
  if (nm <= 1e8) return 'microwave';
  return 'radio';
}
