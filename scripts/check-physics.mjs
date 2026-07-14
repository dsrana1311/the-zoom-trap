/* Numerical verification of the optics model + lab calibration.
   Run: npm run check:physics */
import {
  besselJ1, airyU, airy, thetaMinRad, thetaMinArcsec, valleyDepth,
  fitSlopeThroughOrigin, RAYLEIGH, RAD_TO_ARCSEC,
} from '../src/physics/optics.js';
import { diffractionBlur } from '../src/physics/diffraction.js';

let failures = 0;
function check(name, actual, expected, tol) {
  const ok = Math.abs(actual - expected) <= tol;
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: got ${actual}, expected ${expected} ±${tol}`);
}

console.log('--- Bessel / Airy fundamentals ---');
let lo = 3.5, hi = 4.2;
for (let i = 0; i < 60; i++) {
  const mid = (lo + hi) / 2;
  if (besselJ1(mid) > 0) lo = mid; else hi = mid;
}
check('first zero of J1', (lo + hi) / 2, 3.83171, 1e-4);
check('RAYLEIGH constant = zero/π', RAYLEIGH, 3.83171 / Math.PI, 1e-4);
check('Airy peak', airyU(0), 1, 1e-9);
check('Airy at first zero', airyU(3.83171), 0, 1e-6);

console.log('--- One model, two routes: the MTF path must equal the Airy path ---');
// The Moon/plaque renderer blurs scenes via the analytic circular-aperture
// OTF. Blurring a point source that way must reproduce the very same Airy
// pattern the star renderer draws directly.
{
  const n = 256, D = 1, lambda = 550e-9;
  const thetaR = thetaMinRad(lambda, D);
  const radPerPx = thetaR / 12;
  const field = new Float64Array(n * n);
  field[(n / 2) * n + n / 2] = 1;
  const out = diffractionBlur(field, n, radPerPx, lambda, D);
  const peak = out[(n / 2) * n + n / 2];
  let worst = 0;
  for (let dx = 0; dx <= 40; dx++) {
    const err = Math.abs(out[(n / 2) * n + n / 2 + dx] / peak - airy(dx * radPerPx, lambda, D));
    if (err > worst) worst = err;
  }
  check('max |MTF route − Airy route| over 40 px', worst, 0, 5e-4);
  let minV = Infinity, minAt = 0;
  for (let dx = 6; dx <= 20; dx++) {
    if (out[(n / 2) * n + n / 2 + dx] < minV) { minV = out[(n / 2) * n + n / 2 + dx]; minAt = dx; }
  }
  check('first dark ring lands at the Rayleigh radius (px)', minAt, 12, 0.5);
}

console.log('--- Real numbers quoted in the lesson ---');
check('100 m dish at λ=21cm, arcsec', thetaMinArcsec(0.21, 100), 528, 3);
check('2 m optical at 550nm, arcsec', thetaMinArcsec(550e-9, 2), 0.069, 0.001);

console.log('--- The cold open and the capstone (the plaque) ---');
const AS_PER_M = RAD_TO_ARCSEC / 3.844e8;
const plaqueAs = 0.229 * AS_PER_M;                   // plaque width
check('plaque width, µas', plaqueAs * 1e6, 123, 3);
const coldOpen = thetaMinArcsec(550e-9, 0.6);        // the 0.6 m cold-open scope
check('cold-open scope θ_min, arcsec', coldOpen, 0.231, 0.003);
console.log(`      plaque is ${(coldOpen / plaqueAs).toFixed(0)}× smaller than the cold-open blur — unreadable at any zoom`);
// capstone: reading needs ~3 resolution elements per ~16.5 mm letter
const LETTER_AS = (0.0165 / 3) * AS_PER_M;
check('letter criterion, µas', LETTER_AS * 1e6, 2.95, 0.1);
const dNeeded = (RAYLEIGH * 550e-9) / (LETTER_AS / RAD_TO_ARCSEC);
check('aperture to read the plaque, km', dNeeded / 1000, 47, 3);
// EHT single line: Earth-sized dish for 40 µas at 1.3 mm — sanity only
const dEHT = (RAYLEIGH * 1.3e-3) / (40e-6 / RAD_TO_ARCSEC);
check('EHT-class aperture, km', dEHT / 1000, 8180, 100);

console.log('--- Valley-depth calibration (the "barely resolved" judgment) ---');
const D0 = 1, L0 = 550e-9;
const thetaR = (RAYLEIGH * L0) / D0;
check('valley depth at s = 1.22λ/D', valleyDepth(L0, D0, thetaR), 0.265, 0.01);
for (const dip of [0.05, 0.10, 0.15, 0.20, 0.265]) {
  let a = 0.7 * thetaR, b = 1.4 * thetaR;
  for (let i = 0; i < 60; i++) {
    const m = (a + b) / 2;
    if (valleyDepth(L0, D0, m) < dip) a = m; else b = m;
  }
  const sOverR = ((a + b) / 2) / thetaR;
  console.log(`      dip ${(dip * 100).toFixed(1).padStart(4)}% is just visible at s = ${sOverR.toFixed(3)} × (1.22λ/D)  → learner constant ≈ ${(sOverR * RAYLEIGH).toFixed(2)}`);
}

console.log('--- Simulated learner runs the FREE lab ---');
// No protocol anymore: the learner picks their own apertures and colors.
// Simulate a plausible wander — assorted D, three self-chosen colors,
// wobbly "barely visible" judgments — and the origin fit must still land
// near 1.22.
const choices = [
  { D: 0.7, nm: 550 }, { D: 1.4, nm: 550 }, { D: 3.1, nm: 550 }, { D: 6.5, nm: 550 },
  { D: 0.4, nm: 430 }, { D: 2.2, nm: 430 }, { D: 8.8, nm: 430 },
  { D: 0.9, nm: 670 }, { D: 4.4, nm: 670 }, { D: 7.2, nm: 670 },
];
const points = choices.map(({ D, nm }, i) => {
  const lambda = nm * 1e-9;
  const dipJudgment = 0.12 + 0.06 * Math.sin(i * 2.7); // human wobble 12–18%
  const tR = (RAYLEIGH * lambda) / D;
  let a = 0.7 * tR, b = 1.4 * tR;
  for (let k = 0; k < 60; k++) {
    const m = (a + b) / 2;
    if (valleyDepth(lambda, D, m) < dipJudgment) a = m; else b = m;
  }
  return { x: lambda / D, y: (a + b) / 2 };
});
const slope = fitSlopeThroughOrigin(points);
console.log(`      fitted slope from a free-roaming learner: ${slope.toFixed(3)}`);
check('free-lab learner slope in honest range', slope, 1.17, 0.12);

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
