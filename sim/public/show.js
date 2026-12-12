/**
 * In-browser STAEXE show. Same motion and pixel pattern as
 * firmware/STAEXE/staexe_choreography.cpp, so the hosted page still
 * plays when the frame socket is down or is an older build.
 *
 * Arms sweep continuously. Arms 2 and 6 (indexes 1 and 5) use their
 * own amplitude and phase, so they never sit on a neighbor.
 * Tubes run a full-brightness rainbow, a comet, then color blocks.
 */
const LEDS_PER_STRIP = 70;
const MOTOR_COUNT = 12;

/** @type {number[]} degrees */
const AMP = [58, 80, 52, 64, 60, 84, 55, 70, 48, 66, 74, 62];
/** @type {number[]} radians */
const PHASE = [0.0, 2.4, 0.7, 3.1, 1.2, 4.0, 1.8, 4.6, 2.2, 5.2, 2.8, 0.4];

function hueToRgb(hue, out, at) {
  let h = hue % 360;
  if (h < 0) h += 360;
  const region = Math.floor(h / 60);
  const rem = ((h % 60) * 255) / 60;
  const q = 255 - rem;
  let r = 0;
  let g = 0;
  let b = 0;
  if (region === 0) { r = 255; g = rem; b = 0; }
  else if (region === 1) { r = q; g = 255; b = 0; }
  else if (region === 2) { r = 0; g = 255; b = rem; }
  else if (region === 3) { r = 0; g = q; b = 255; }
  else if (region === 4) { r = rem; g = 0; b = 255; }
  else { r = 255; g = 0; b = q; }
  out[at] = r & 255;
  out[at + 1] = g & 255;
  out[at + 2] = b & 255;
}

function renderLeds(now, leds) {
  const effect = Math.floor(now / 7000) % 3;
  for (let i = 0; i < LEDS_PER_STRIP; i++) {
    if (effect === 0) {
      hueToRgb(i * (360 / LEDS_PER_STRIP) + now / 6, leds, i * 3);
    } else if (effect === 1) {
      const head = Math.floor(now / 18) % LEDS_PER_STRIP;
      let dist = Math.abs(i - head);
      if (dist > LEDS_PER_STRIP / 2) dist = LEDS_PER_STRIP - dist;
      const hue = (now / 10 + i * 4) % 360;
      if (dist === 0) {
        leds[i * 3] = 255;
        leds[i * 3 + 1] = 255;
        leds[i * 3 + 2] = 255;
      } else if (dist < 14) {
        hueToRgb(hue, leds, i * 3);
        const mix = 1 - dist / 14;
        leds[i * 3] = Math.min(255, leds[i * 3] + mix * 255);
        leds[i * 3 + 1] = Math.min(255, leds[i * 3 + 1] + mix * 255);
        leds[i * 3 + 2] = Math.min(255, leds[i * 3 + 2] + mix * 180);
      } else {
        hueToRgb(hue, leds, i * 3);
      }
    } else {
      const block = Math.floor((i + now / 35) / 4) % 6;
      hueToRgb(block * 60, leds, i * 3);
    }
  }
}

/**
 * @param {(frame: { v: number, t: number, leds: Uint8Array, motors: Float32Array }) => void} onFrame
 * @returns {() => void}
 */
export function startShow(onFrame) {
  const leds = new Uint8Array(LEDS_PER_STRIP * 3);
  const motors = new Float32Array(MOTOR_COUNT);
  const origin = performance.now();
  let raf = 0;

  function tick() {
    const now = performance.now() - origin;
    const wave = now * 0.0012;
    for (let i = 0; i < MOTOR_COUNT; i++) {
      motors[i] = AMP[i] * Math.sin(wave + PHASE[i]);
    }
    renderLeds(now, leds);
    onFrame({ v: 2, t: now, leds, motors });
    raf = requestAnimationFrame(tick);
  }

  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}
