// -----------------------------------------------------------------------------
// Device registry: the ventilation unit is the only device type. This file
// keeps the dispatch helpers (discovery, poll pacing, trigger keys) that
// index.js uses.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { TRIGGERS, discover, refresh } from './ventilation.js';

// Every scene trigger key the code fires: each must be declared in the manifest
// `scene_triggers`, or the core answers 404 (see test/manifest.test.js).
export const SCENE_TRIGGER_KEYS = Object.values(TRIGGERS);

export const buildDiscoveredDevices = discover;

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 120 s interval does not slip to 180 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * Create the `onPoll` dispatcher. Gladys polls once a minute; the user's
 * `poll_frequency` is applied by skipping the polls in between. One cloud read
 * refreshes every unit of the account, so the pace is global. Resolves `true`
 * when the account was read, `false` when the poll was skipped.
 */
export function createPoller() {
  let lastRead;
  return async function poll(gladys, config) {
    const now = Date.now();
    if (
      lastRead !== undefined &&
      now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    lastRead = now;
    await refresh(gladys, config);
    return true;
  };
}
