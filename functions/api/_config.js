// Cloudflare Pages KV & Environment Configuration Helper

const CONFIG_KEYS = [
  'TWILIO_ACCOUNT_SID',
  'TWILIO_AUTH_TOKEN',
  'TWILIO_API_KEY',
  'TWILIO_API_SECRET',
  'TWILIO_TWIML_APP_SID',
  'TWILIO_CALLER_ID',
  'APP_PASSCODE',
  'NOTIFICATION_PHONE_NUMBER',
  'MISSED_CALL_SMS_BODY',
  'MISSED_CALL_VOICE_GREETING',
  'VOICEMAIL_GREETING_MODE',
  'VOICEMAIL_GREETING_HAS_AUDIO',
  'DEFAULT_CLIENT_IDENTITY',
  'ALLOWED_ORIGIN',
  'SESSION_SECRET',
];

/**
 * Retrieves a configuration value checking:
 * 1. Cloudflare KV namespace (env.SOFTPHONE_CONFIG)
 * 2. Cloudflare environment variables (env)
 * 3. process.env (Node.js fallback for tests)
 */
export async function getConfig(env, key) {
  if (env?.SOFTPHONE_CONFIG && typeof env.SOFTPHONE_CONFIG.get === 'function') {
    try {
      const val = await env.SOFTPHONE_CONFIG.get(key);
      if (val !== null && val !== undefined && val !== '') {
        return val.trim();
      }
    } catch (err) {
      console.warn(`[KV Config Read Error for ${key}]:`, err.message || err);
    }
  }

  const envVal = env?.[key] || (typeof process !== 'undefined' ? process.env?.[key] : '');
  return (envVal || '').trim();
}

/**
 * Saves a single key-value configuration into Cloudflare KV.
 */
export async function setConfig(env, key, value) {
  if (env?.SOFTPHONE_CONFIG && typeof env.SOFTPHONE_CONFIG.put === 'function') {
    await env.SOFTPHONE_CONFIG.put(key, String(value ?? '').trim());
    return true;
  }
  return false;
}

/**
 * Saves multiple configuration pairs into Cloudflare KV.
 */
export async function setMultiConfig(env, entries = {}) {
  if (env?.SOFTPHONE_CONFIG && typeof env.SOFTPHONE_CONFIG.put === 'function') {
    const promises = Object.entries(entries).map(([k, v]) =>
      env.SOFTPHONE_CONFIG.put(k, String(v ?? '').trim())
    );
    await Promise.all(promises);
    return true;
  }
  return false;
}

/**
 * Loads all core Softphone configuration settings into an object.
 */
export async function getAllConfig(env) {
  const result = {};
  await Promise.all(
    CONFIG_KEYS.map(async (key) => {
      result[key] = await getConfig(env, key);
    })
  );
  return result;
}
