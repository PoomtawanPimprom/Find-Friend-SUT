const runtime = globalThis as {
  API_BASE_URL?: string;
  process?: { env?: Record<string, string | undefined> };
};

/** Address of the backend: from config.js in the browser, from the environment on the server. */
export const API_BASE_URL = (
  runtime.API_BASE_URL ||
  runtime.process?.env?.['API_BASE_URL'] ||
  'http://localhost:3000'
).replace(/\/+$/, '');
