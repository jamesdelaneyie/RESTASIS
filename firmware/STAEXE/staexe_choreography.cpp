/*********************************************************
 * STAEXE — LED + motor choreography
 *
 * Pure-ish logic: only touches staexe_leds + display/motor shims.
 * Safe for Mega: fixed arrays, no heap, no STL.
 *********************************************************/
#include "staexe_choreography.h"
#include "staexe_display.h"
#include "staexe_config.h"

#ifndef SIMULATOR
#include <Arduino.h>
#else
#include "arduino_shim.h"
#endif
#include <math.h>

/* Arms 2 and 6 are indexes 1 and 5. Their amplitude and phase are
 * their own, so they cannot sit still or copy the arm beside them.
 * Order matches the numbered hubs in the preview. */
static const float k_amp[STAEXE_MOTOR_COUNT] = {
    58.0f, 80.0f, 52.0f, 64.0f, 60.0f, 84.0f,
    55.0f, 70.0f, 48.0f, 66.0f, 74.0f, 62.0f};
static const float k_phase[STAEXE_MOTOR_COUNT] = {
    0.0f, 2.4f, 0.7f, 3.1f, 1.2f, 4.0f,
    1.8f, 4.6f, 2.2f, 5.2f, 2.8f, 0.4f};

static void write_hue(int pixel, int hue) {
  int h = hue % 360;
  if (h < 0) h += 360;
  int region = h / 60;
  int rem = ((h % 60) * 255) / 60;
  int q = 255 - rem;
  uint8_t r = 0, g = 0, b = 0;
  switch (region) {
    case 0: r = 255; g = (uint8_t)rem; b = 0; break;
    case 1: r = (uint8_t)q; g = 255; b = 0; break;
    case 2: r = 0; g = 255; b = (uint8_t)rem; break;
    case 3: r = 0; g = (uint8_t)q; b = 255; break;
    case 4: r = (uint8_t)rem; g = 0; b = 255; break;
    default: r = 255; g = 0; b = (uint8_t)q; break;
  }
  staexe_leds[pixel].r = r;
  staexe_leds[pixel].g = g;
  staexe_leds[pixel].b = b;
}

static void render_show(unsigned long now) {
  int effect = (int)((now / 7000ul) % 3ul);
  for (int i = 0; i < STAEXE_LEDS_PER_STRIP; i++) {
    if (effect == 0) {
      write_hue(i, (i * 360) / STAEXE_LEDS_PER_STRIP + (int)(now / 6ul));
    } else if (effect == 1) {
      int head = (int)((now / 18ul) % (unsigned)STAEXE_LEDS_PER_STRIP);
      int dist = i - head;
      if (dist < 0) dist = -dist;
      if (dist > STAEXE_LEDS_PER_STRIP / 2) dist = STAEXE_LEDS_PER_STRIP - dist;
      if (dist == 0) {
        staexe_leds[i].r = 255;
        staexe_leds[i].g = 255;
        staexe_leds[i].b = 255;
      } else {
        write_hue(i, (int)(now / 10ul) + i * 4);
        if (dist < 14) {
          int mix = 255 - (dist * 255) / 14;
          int r = staexe_leds[i].r + mix;
          int g = staexe_leds[i].g + mix;
          int b = staexe_leds[i].b + (mix * 180) / 255;
          if (r > 255) r = 255;
          if (g > 255) g = 255;
          if (b > 255) b = 255;
          staexe_leds[i].r = (uint8_t)r;
          staexe_leds[i].g = (uint8_t)g;
          staexe_leds[i].b = (uint8_t)b;
        }
      }
    } else {
      int block = ((i + (int)(now / 35ul)) / 4) % 6;
      write_hue(i, block * 60);
    }
  }
}

void choreography_setup(void) {
  display_clear();
}

void choreography_loop(unsigned long now_ms) {
  float pose[STAEXE_MOTOR_COUNT];
  float wave = (float)now_ms * 0.0012f;
  for (int i = 0; i < STAEXE_MOTOR_COUNT; i++) {
    pose[i] = k_amp[i] * sinf(wave + k_phase[i]);
  }
  motors_set_absolute(pose);
  render_show(now_ms);
  display_show();
}
