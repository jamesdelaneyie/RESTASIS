/*********************************************************
 * STAEXE — shared configuration (Arduino Mega + simulator)
 *
 * Keep this lean: fixed sizes only, no dynamic allocation.
 * Mega SRAM is ~8KB; the LED frame alone is 70 * 3 = 210 bytes
 * when strips share one buffer (mirrored mode).
 *********************************************************/
#ifndef STAEXE_CONFIG_H
#define STAEXE_CONFIG_H

#define STAEXE_LED_STRIPS 18
#define STAEXE_LEDS_PER_STRIP 70
#define STAEXE_MOTOR_COUNT 12

/*
 * Physical layout (photos + PIXI sim):
 *   Pointy-top hexagon, dark radials hub → vertices
 *   12 motors in pairs at the 6 vertices
 *   strips 0..11  — LED tubes on motor arms; rest (0°) hangs straight down
 *   strips 12..17 — fixed tubes on outer hexagon struts
 * Festival hex.ino moves ±30° or ±60°. Every motor swings; pairs at a
 * vertex open in opposite directions so none of the twelve arms stay parked.
 * Firmware still mirrors one 70-pixel buffer across all strips.
 */

/* Full WS2812 channel. The preview paints this value directly, so 255 is
 * as bright as the page can show. */
#ifndef STAEXE_MAX_BRIGHTNESS
#define STAEXE_MAX_BRIGHTNESS 255
#endif

/* Choreography cadence (ms) — LEDs and motors share this pulse */
#ifndef STAEXE_LED_INTERVAL_MS
#define STAEXE_LED_INTERVAL_MS 10000
#endif

#ifndef STAEXE_MOTOR_INTERVAL_MS
#define STAEXE_MOTOR_INTERVAL_MS 10000
#endif

/* Stepper profile used by firmware and for sim timing estimates */
#ifndef STAEXE_MOTOR_RPM
#define STAEXE_MOTOR_RPM 60
#endif

#endif /* STAEXE_CONFIG_H */
