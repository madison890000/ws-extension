import type { RuntimePlugin } from '../shared/types';

const STORAGE_KEY_ENABLED = 'plugin:number-checker:enabled';
const STORAGE_KEY_LAST_RESULT = 'plugin:number-checker:last-result';

interface SetEnabledPayload {
  enabled: boolean;
}

interface ValidateNumberPayload {
  input: string;
  defaultCountryCode?: string;
}

interface NumberValidationResult {
  input: string;
  normalizedInput: string;
  digitsOnly: string;
  e164Candidate: string;
  isValid: boolean;
  reason: string;
  defaultCountryCode: string;
  countryCodeUsed: string;
  checkedAt: number;
}

function parseSetEnabledPayload(payload: unknown): SetEnabledPayload {
  if (typeof payload !== 'object' || payload === null || !('enabled' in payload)) {
    throw new Error('SET_ENABLED payload must be an object with boolean `enabled`.');
  }

  const enabled = (payload as { enabled: unknown }).enabled;
  if (typeof enabled !== 'boolean') {
    throw new Error('SET_ENABLED payload `enabled` must be boolean.');
  }

  return { enabled };
}

function parseValidatePayload(payload: unknown): ValidateNumberPayload {
  if (typeof payload !== 'object' || payload === null || !('input' in payload)) {
    throw new Error('VALIDATE_NUMBER payload must be an object with string `input`.');
  }

  const input = (payload as { input: unknown }).input;
  const defaultCountryCode = (payload as { defaultCountryCode?: unknown }).defaultCountryCode;

  if (typeof input !== 'string') {
    throw new Error('VALIDATE_NUMBER payload `input` must be string.');
  }

  if (defaultCountryCode !== undefined && typeof defaultCountryCode !== 'string') {
    throw new Error('VALIDATE_NUMBER payload `defaultCountryCode` must be string when provided.');
  }

  return {
    input,
    defaultCountryCode
  };
}

function sanitizeCountryCode(value: string | undefined, fallback = '64'): string {
  const digits = (value ?? fallback).replace(/\D+/g, '');
  return digits.length > 0 ? digits : fallback;
}

function validateNumber(payload: ValidateNumberPayload): NumberValidationResult {
  const normalizedInput = payload.input.trim();
  const defaultCountryCode = sanitizeCountryCode(payload.defaultCountryCode, '64');
  const hasPlusPrefix = normalizedInput.startsWith('+');
  const digitsOnly = normalizedInput.replace(/\D+/g, '');

  if (digitsOnly.length === 0) {
    return {
      input: payload.input,
      normalizedInput,
      digitsOnly,
      e164Candidate: '',
      isValid: false,
      reason: 'No digits found.',
      defaultCountryCode,
      countryCodeUsed: defaultCountryCode,
      checkedAt: Date.now()
    };
  }

  let subscriberDigits = digitsOnly;
  let countryCodeUsed = defaultCountryCode;

  if (hasPlusPrefix) {
    const minCountryCodeLength = 1;
    const maxCountryCodeLength = Math.min(3, digitsOnly.length - 4);

    if (maxCountryCodeLength >= minCountryCodeLength) {
      countryCodeUsed = digitsOnly.slice(0, maxCountryCodeLength);
      subscriberDigits = digitsOnly.slice(maxCountryCodeLength);
    }
  } else if (digitsOnly.startsWith('00') && digitsOnly.length > 4) {
    const withoutPrefix = digitsOnly.slice(2);
    const ccLength = Math.min(3, Math.max(1, withoutPrefix.length - 4));
    countryCodeUsed = withoutPrefix.slice(0, ccLength);
    subscriberDigits = withoutPrefix.slice(ccLength);
  } else if (digitsOnly.startsWith('0') && digitsOnly.length >= 9) {
    subscriberDigits = digitsOnly.slice(1);
  }

  const totalDigits = `${countryCodeUsed}${subscriberDigits}`;
  const isDigitLengthValid = totalDigits.length >= 8 && totalDigits.length <= 15;

  const isValid = /^[1-9]\d{0,2}$/.test(countryCodeUsed) && /^\d{4,14}$/.test(subscriberDigits) && isDigitLengthValid;

  const reason = isValid
    ? 'Valid E.164 candidate.'
    : 'Expected 8-15 total digits with a non-zero country code and at least 4 subscriber digits.';

  return {
    input: payload.input,
    normalizedInput,
    digitsOnly,
    e164Candidate: `+${countryCodeUsed}${subscriberDigits}`,
    isValid,
    reason,
    defaultCountryCode,
    countryCodeUsed,
    checkedAt: Date.now()
  };
}

async function readEnabled(defaultValue = true): Promise<boolean> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_ENABLED);
  const value = stored[STORAGE_KEY_ENABLED];
  return typeof value === 'boolean' ? value : defaultValue;
}

async function readLastResult(): Promise<NumberValidationResult | null> {
  const stored = await chrome.storage.local.get(STORAGE_KEY_LAST_RESULT);
  const value = stored[STORAGE_KEY_LAST_RESULT];
  if (typeof value !== 'object' || value === null) return null;
  return value as NumberValidationResult;
}

async function writeEnabled(enabled: boolean): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_ENABLED]: enabled });
}

async function writeLastResult(result: NumberValidationResult): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY_LAST_RESULT]: result });
}

export function createNumberCheckerPlugin(): RuntimePlugin {
  const plugin: RuntimePlugin = {
    meta: {
      id: 'number-checker',
      title: 'Number Checker',
      category: 'validation'
    },
    state: {
      enabled: true,
      health: 'healthy'
    },
    async init() {
      const enabled = await readEnabled(true);
      plugin.state.enabled = enabled;
      plugin.state.health = enabled ? 'healthy' : 'stopped';
      plugin.state.lastError = undefined;
    },
    async execute(command, payload) {
      if (command === 'GET_STATUS') {
        return {
          enabled: plugin.state.enabled,
          health: plugin.state.health,
          lastResult: await readLastResult()
        };
      }

      if (command === 'SET_ENABLED') {
        const parsed = parseSetEnabledPayload(payload);
        plugin.state.enabled = parsed.enabled;
        plugin.state.health = parsed.enabled ? 'healthy' : 'stopped';
        await writeEnabled(parsed.enabled);

        return {
          ok: true,
          enabled: plugin.state.enabled,
          health: plugin.state.health
        };
      }

      if (command === 'VALIDATE_NUMBER') {
        if (!plugin.state.enabled) {
          throw new Error('number-checker is disabled. Enable it before running validation.');
        }

        const parsed = parseValidatePayload(payload);
        const result = validateNumber(parsed);
        await writeLastResult(result);

        return {
          ok: true,
          ...result
        };
      }

      if (command === 'GET_LAST_RESULT') {
        return {
          enabled: plugin.state.enabled,
          lastResult: await readLastResult()
        };
      }

      throw new Error(`Unsupported command for number-checker: ${command}`);
    }
  };

  return plugin;
}

export const __numberCheckerInternals = {
  parseSetEnabledPayload,
  parseValidatePayload,
  validateNumber,
  sanitizeCountryCode
};
