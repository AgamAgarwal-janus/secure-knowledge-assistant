import 'dotenv/config';
import { createHash, timingSafeEqual } from 'node:crypto';

const configuredKeys = [
  {
    key: process.env.EMPLOYEE_API_KEY,
    team: 'employee',
  },
  {
    key: process.env.HR_API_KEY,
    team: 'hr',
  },
  {
    key: process.env.FINANCE_API_KEY,
    team: 'finance',
  },
];

if (configuredKeys.some((item) => !item.key?.trim())) {
  throw new Error('API keys are not configured');
}

if (new Set(configuredKeys.map((item) => item.key)).size !== 3) {
  throw new Error('API keys must be unique');
}

function hashKey(key) {
  return createHash('sha256').update(key).digest();
}

const apiKeys = configuredKeys.map((item) => ({
  hash: hashKey(item.key),
  team: item.team,
}));

export function authenticateApiKey(apiKey) {
  if (typeof apiKey !== 'string' || !apiKey.trim()) {
    return null;
  }

  const providedHash = hashKey(apiKey);

  const matchedKey = apiKeys.find((item) =>
    timingSafeEqual(item.hash, providedHash),
  );

  if (!matchedKey) {
    return null;
  }

  return {
    team: matchedKey.team,
  };
}
