import { APIConnectionError, APIError, APITimeoutError, errorFromResponse, type ErrorBody } from './errors.js';
import {
  API_KEY_ENV,
  DEFAULT_BASE_URL,
  DEFAULT_MAX_RETRIES,
  DEFAULT_TIMEOUT_MS,
  RETRY_AFTER_CAP_SECONDS,
  USER_AGENT_PREFIX,
  VERSION,
} from './constants.js';

export { VERSION };

export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
export type QueryValue = string | number | boolean | readonly (string | number)[] | null | undefined;

export interface FetchInit {
  method: 'GET' | 'POST';
  headers: Record<string, string>;
  redirect: 'manual';
  signal: AbortSignal;
  body?: string;
}

export interface FetchResponse {
  status: number;
  headers: { forEach(callback: (value: string, name: string) => void): void };
  text(): Promise<string>;
}

export type Fetch = (url: string, init: FetchInit) => Promise<FetchResponse>;

interface Received {
  status: number;
  headers: Headers;
  text: string;
}

export interface ClientOptions {
  /** Your API key. Defaults to the PODCASTDATA_API_KEY environment variable. */
  apiKey?: string | undefined;
  /** Defaults to https://api.podcastdataapi.com. */
  baseURL?: string | undefined;
  /** Milliseconds before a request attempt is abandoned, including reading the response. Default 60000. */
  timeout?: number | undefined;
  /** Retries after a connection error, timeout, 408, 429 (except `quota_exceeded`) or 5xx. Default 2. */
  maxRetries?: number | undefined;
  /** A fetch implementation, e.g. to send requests through a proxy. */
  fetch?: Fetch | undefined;
}

export interface RequestSpec {
  method: 'GET' | 'POST';
  path: string;
  query?: Record<string, QueryValue>;
  body?: object;
}

const environmentKey = (): string | undefined => {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  return env?.[API_KEY_ENV];
};

const runtime = (): string => {
  const node = (globalThis as { process?: { versions?: { node?: string } } }).process?.versions?.node;
  return node ? `node/${node}` : 'js/unknown';
};

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

const backoffMs = (attempt: number): number => Math.min(500 * 2 ** attempt, 8_000) * (1 - Math.random() * 0.25);

const retryAfterMs = (headers: Headers): number | null => {
  const value = headers.get('retry-after');
  if (!value) return null;
  const seconds = Number(value);
  if (value.trim() !== '' && !Number.isNaN(seconds)) return Number.isFinite(seconds) ? Math.max(0, seconds * 1000) : null;
  const date = Date.parse(value);
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now());
};

const shouldRetry = (error: APIError): boolean => {
  if (error.status === 429) return error.code !== 'quota_exceeded';
  return error.status === 408 || error.status >= 500;
};

export class Core {
  readonly baseURL: string;
  readonly timeout: number;
  readonly maxRetries: number;
  readonly #apiKey: string;
  readonly #fetch: Fetch;

  constructor(options: ClientOptions = {}) {
    const apiKey = options.apiKey ?? environmentKey();
    if (!apiKey) throw new Error(`Missing API key: pass { apiKey } or set ${API_KEY_ENV}.`);
    if (!/^[\x21-\x7e]+$/.test(apiKey)) throw new Error('The API key has spaces, line breaks or other characters an HTTP header cannot carry.');
    this.#apiKey = apiKey;
    this.baseURL = (options.baseURL ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
    this.timeout = options.timeout ?? DEFAULT_TIMEOUT_MS;
    if (!(this.timeout > 0)) throw new Error('timeout must be positive.');
    this.maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
    this.#fetch = options.fetch ?? ((url, init) => fetch(url, init));
  }

  private url(path: string, query: Record<string, QueryValue> = {}): string {
    const search = new URLSearchParams();
    for (const [name, value] of Object.entries(query)) {
      if (value === undefined || value === null || (Array.isArray(value) && value.length === 0)) continue;
      search.set(name, Array.isArray(value) ? value.join(',') : String(value));
    }
    const text = search.toString();
    return `${this.baseURL}${path}${text ? `?${text}` : ''}`;
  }

  private headers(hasBody: boolean): Record<string, string> {
    const headers: Record<string, string> = {
      'X-API-KEY': this.#apiKey,
      Accept: 'application/json',
      'User-Agent': `${USER_AGENT_PREFIX}/${VERSION} ${runtime()}`,
    };
    if (hasBody) headers['Content-Type'] = 'application/json';
    return headers;
  }

  private async attempt(url: string, spec: RequestSpec): Promise<Received> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeout);
    try {
      const response = await this.#fetch(url, {
        method: spec.method,
        headers: this.headers(spec.body !== undefined),
        redirect: 'manual',
        signal: controller.signal,
        ...(spec.body !== undefined ? { body: JSON.stringify(spec.body) } : {}),
      });
      const headers = new Headers();
      response.headers.forEach((value, name) => headers.append(name, value));
      return { status: response.status, headers, text: await response.text() };
    } catch (cause) {
      if (controller.signal.aborted) throw new APITimeoutError();
      throw new APIConnectionError(cause instanceof Error ? cause : new Error(String(cause)));
    } finally {
      clearTimeout(timer);
    }
  }

  async request<T>(spec: RequestSpec): Promise<T> {
    let url = this.url(spec.path, spec.query);
    let redirected = false;
    for (let attempt = 0; ; attempt += 1) {
      let response: Received;
      try {
        response = await this.attempt(url, spec);
      } catch (error) {
        if (error instanceof APIConnectionError && attempt < this.maxRetries) {
          await sleep(backoffMs(attempt));
          continue;
        }
        throw error;
      }
      const { text } = response;
      if (response.status === 308 && !redirected) {
        const location = response.headers.get('location');
        const target = location ? new URL(location, this.baseURL) : null;
        if (target && target.origin === new URL(this.baseURL).origin) {
          url = target.toString();
          redirected = true;
          attempt -= 1;
          continue;
        }
      }
      if (response.status >= 200 && response.status < 300) {
        try {
          return JSON.parse(text) as T;
        } catch {
          throw new APIError(response.status, { error: { message: 'The API returned a response that is not JSON.' } }, response.headers);
        }
      }
      let body: ErrorBody | null = null;
      try {
        body = JSON.parse(text) as ErrorBody;
      } catch {
        body = null;
      }
      const error = errorFromResponse(response.status, body, response.headers);
      if (shouldRetry(error) && attempt < this.maxRetries) {
        const wait = retryAfterMs(response.headers);
        if (wait !== null && wait > RETRY_AFTER_CAP_SECONDS * 1000) throw error;
        await sleep(wait ?? backoffMs(attempt));
        continue;
      }
      throw error;
    }
  }
}
