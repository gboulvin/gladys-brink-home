// -----------------------------------------------------------------------------
// Brink Home cloud client (www.brink-home.com).
//
// The portal has no public documentation: the flow below (OIDC authorization
// code + PKCE, then `systems`, `uidescription`, `parameter-values`) follows the
// community Home Assistant integration. It has NOT been run against the real
// portal yet: every URL and parameter id lives in this file, so a fix is one
// edit here. The `fetch` implementation is injectable, which is how the tests
// run without network.
// Credentials and tokens are never logged.
// -----------------------------------------------------------------------------

import { createHash, randomBytes } from 'node:crypto';

export const BASE_URL = 'https://www.brink-home.com';
const API = `${BASE_URL}/portal/api`;
const CLIENT_ID = 'brink-home-web';
const REDIRECT_URI = `${BASE_URL}/signin-callback`;
// `fetch` alone waits up to 5 minutes for a silent server: every request gives
// up after this delay.
export const REQUEST_TIMEOUT_MS = 15_000;

// Numeric ids of the unit parameters (from the community integration).
export const PARAMS = {
  VENTILATION_LEVEL: 16011,
  OPERATING_MODE: 16012,
  FRESH_AIR_TEMP: 16001,
  SUPPLY_TEMP: 16002,
  EXHAUST_TEMP: 16003,
  HUMIDITY: 16004,
  CO2: 16005,
  SUPPLY_FLOW: 16006,
  EXHAUST_FLOW: 16007,
  FILTER_DAYS: 16008,
  FILTER_DIRTY: 16009,
  ALERT_COUNT: 16010,
};

// Operating modes: the number the unit expects, and the key Gladys shows.
export const MODES = { auto: 0, manual: 1, holiday: 2, party: 3, night: 4 };
export const MODE_KEYS = Object.keys(MODES);
export const LEVELS = [0, 1, 2, 3];

export class BrinkAuthError extends Error {}

const b64url = (buf) => buf.toString('base64url');

export function createClient({ fetchImpl = fetch, username, password }) {
  let token = null;

  async function login() {
    const verifier = b64url(randomBytes(32));
    const challenge = b64url(createHash('sha256').update(verifier).digest());
    const query = new URLSearchParams({
      client_id: CLIENT_ID,
      redirect_uri: REDIRECT_URI,
      response_type: 'code',
      scope: 'openid profile',
      code_challenge: challenge,
      code_challenge_method: 'S256',
    });
    const authorize = await fetchImpl(`${BASE_URL}/connect/authorize?${query}`, {
      method: 'POST',
      redirect: 'manual',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ username, password }),
    });
    if (authorize.status === 401 || authorize.status === 403) {
      throw new BrinkAuthError('Brink Home refused the credentials');
    }
    const location = authorize.headers.get('location') ?? '';
    const code = new URL(location, BASE_URL).searchParams.get('code');
    if (!code) {
      throw new BrinkAuthError('Brink Home refused the credentials');
    }
    const res = await fetchImpl(`${BASE_URL}/connect/token`, {
      method: 'POST',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: CLIENT_ID,
        redirect_uri: REDIRECT_URI,
        code,
        code_verifier: verifier,
      }),
    });
    if (!res.ok) {
      throw new BrinkAuthError(`Brink Home token request failed (HTTP ${res.status})`);
    }
    token = (await res.json()).access_token;
  }

  async function call(method, path, body, retry = true) {
    if (!token) {
      await login();
    }
    const res = await fetchImpl(`${API}/${path}`, {
      method,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (res.status === 401 && retry) {
      token = null;
      return call(method, path, body, false);
    }
    if (!res.ok) {
      throw new Error(`Brink Home request ${method} ${path} failed (HTTP ${res.status})`);
    }
    return res.status === 204 ? null : res.json();
  }

  return {
    /** Units of the account: [{ id, serial, name, gatewayOnline }]. */
    async getSystems() {
      const list = await call('GET', 'systems');
      return list.map((s) => ({
        id: String(s.id ?? s.systemId),
        serial: s.serialNumber ? String(s.serialNumber) : null,
        name: s.name ?? `Brink ${s.id ?? s.systemId}`,
        gatewayOnline: s.gatewayState !== 'offline' && s.isOnline !== false,
      }));
    },
    /** Current values of a unit: Map<parameterId, number>. */
    async getValues(systemId) {
      const res = await call('GET', `systems/${systemId}/uidescription`);
      const values = new Map();
      for (const v of res.values ?? []) {
        const n = Number(v.value);
        if (Number.isFinite(n)) {
          values.set(Number(v.parameterId), n);
        }
      }
      return values;
    },
    async setValue(systemId, parameterId, value) {
      await call('PUT', `systems/${systemId}/parameter-values`, {
        values: [{ parameterId, value }],
      });
    },
  };
}
