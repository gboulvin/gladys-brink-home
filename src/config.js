// -----------------------------------------------------------------------------
// Integration configuration: defaults and normalization of what the user fills
// in from the manifest `config_schema`, so the code never meets `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  username: '',
  password: '',
  // Seconds between two reads of a unit. Gladys polls once a minute at most:
  // slower intervals skip polls (see createPoller in src/devices/index.js).
  poll_frequency: 120,
};

export const MIN_POLL_FREQUENCY = 60;

export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    username: String(raw.username ?? '').trim(),
    password: String(raw.password ?? ''),
    poll_frequency: Number.isFinite(poll)
      ? Math.max(MIN_POLL_FREQUENCY, poll)
      : DEFAULT_CONFIG.poll_frequency,
  };
}

export function hasCredentials(config) {
  return config.username !== '' && config.password !== '';
}
