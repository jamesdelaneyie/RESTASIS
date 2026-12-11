/**
 * In-browser festival show. Same cues as firmware/STAEXE/staexe_choreography.cpp
 * and the same arm timing as sim/motors_sim.cpp, so the page still moves when
 * the frame socket is down (hosted preview).
 *
 * One solid color is mirrored across every tube. Motors swing ±30° or ±60°
 * and back. Pairs open in opposite directions, so arms 2 and 6 move on
 * their own instead of staying parked or copying a neighbor.
 */
const BRIGHTNESS = 255;
const LEDS_PER_STRIP = 70;
const MOTOR_COUNT = 12;
const INTERVAL_MS = 10000;
const RPM = 60;

const PALETTE = [
  [0, 0, 0],
  [BRIGHTNESS, BRIGHTNESS, BRIGHTNESS],
  [BRIGHTNESS, 0, 0],
  [0, BRIGHTNESS, 0],
  [0, 0, BRIGHTNESS],
  [BRIGHTNESS, BRIGHTNESS, 0],
  [0, BRIGHTNESS, BRIGHTNESS],
  [BRIGHTNESS, 0, BRIGHTNESS],
  [BRIGHTNESS, BRIGHTNESS >> 1, 0],
  [BRIGHTNESS >> 1, 0, BRIGHTNESS],
  [BRIGHTNESS, BRIGHTNESS >> 1, BRIGHTNESS >> 1],
];

function randInt(maxExclusive) {
  return Math.floor(Math.random() * maxExclusive);
}

function moveDuration(deltas) {
  let maxDeg = 0;
  for (let i = 0; i < MOTOR_COUNT; i++) maxDeg = Math.max(maxDeg, Math.abs(deltas[i]));
  let ms = (maxDeg / 360) * (60 / RPM) * 1000;
  if (ms < 800) ms = 800;
  if (ms > 4000) ms = 4000;
  return ms;
}

/**
 * @param {(frame: { t: number, leds: Uint8Array, motors: Float32Array }) => void} onFrame
 * @returns {() => void} stop
 */
export function startShow(onFrame) {
  const leds = new Uint8Array(LEDS_PER_STRIP * 3);
  const motors = new Float32Array(MOTOR_COUNT);
  const moveStartAngles = new Float32Array(MOTOR_COUNT);
  const moveTarget = new Float32Array(MOTOR_COUNT);
  let direction = 1;
  let degrees = 30;
  let moving = false;
  let moveStart = 0;
  let moveDur = 0;
  let nextCue = 0;
  let raf = 0;
  const origin = performance.now();

  function fill(r, g, b) {
    for (let i = 0; i < LEDS_PER_STRIP; i++) {
      leds[i * 3] = r;
      leds[i * 3 + 1] = g;
      leds[i * 3 + 2] = b;
    }
  }

  function beginMove(deltas, now) {
    for (let i = 0; i < MOTOR_COUNT; i++) {
      moveStartAngles[i] = motors[i];
      moveTarget[i] = motors[i] + deltas[i];
    }
    moveStart = now;
    moveDur = moveDuration(deltas);
    moving = true;
  }

  function cue(now) {
    const d = direction === 1 ? (degrees = [30, 60][randInt(2)]) : degrees;
    const sign = direction === 1 ? -1 : 1;
    beginMove(
      [
        sign * d, -sign * d, sign * d, sign * d,
        -sign * d, sign * d, -sign * d, sign * d,
        -sign * d, sign * d, sign * d, -sign * d,
      ],
      now,
    );
    direction = direction === 1 ? 0 : 1;
    const color = PALETTE[1 + randInt(10)];
    fill(color[0], color[1], color[2]);
  }

  function tick() {
    const now = performance.now() - origin;
    if (now >= nextCue) {
      cue(now);
      nextCue += INTERVAL_MS;
      if (nextCue <= now) nextCue = now + INTERVAL_MS;
    }
    if (moving) {
      const elapsed = now - moveStart;
      if (elapsed >= moveDur) {
        motors.set(moveTarget);
        moving = false;
      } else {
        let t = elapsed / moveDur;
        t = t * t * (3 - 2 * t);
        for (let i = 0; i < MOTOR_COUNT; i++) {
          motors[i] = moveStartAngles[i] + (moveTarget[i] - moveStartAngles[i]) * t;
        }
      }
    }
    onFrame({ t: now, leds, motors });
    raf = requestAnimationFrame(tick);
  }

  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}
