import type { PodcastCandidate } from './types.js';

export interface ErrorBody {
  error?: {
    code?: string;
    message?: string;
    param?: string;
    candidates?: PodcastCandidate[];
  };
}

export class PodcastDataAPIError extends Error {
  override name = 'PodcastDataAPIError';
}

export class APIError extends PodcastDataAPIError {
  override name = 'APIError';
  /** HTTP status code. */
  readonly status: number;
  /** Machine-readable error code, e.g. `podcast_not_found`. New codes may be added. */
  readonly code: string | undefined;
  /** On 400 errors: the parameter or body field at fault. */
  readonly param: string | undefined;
  /** On `ambiguous_identifier`: the matching podcasts. */
  readonly candidates: PodcastCandidate[] | undefined;
  readonly headers: Headers;

  constructor(status: number, body: ErrorBody | null, headers: Headers) {
    super(body?.error?.message ?? `HTTP ${status}`);
    this.status = status;
    this.code = body?.error?.code;
    this.param = body?.error?.param;
    this.candidates = body?.error?.candidates;
    this.headers = headers;
  }
}

export class BadRequestError extends APIError { override name = 'BadRequestError'; }
export class AuthenticationError extends APIError { override name = 'AuthenticationError'; }
export class PermissionDeniedError extends APIError { override name = 'PermissionDeniedError'; }
export class NotFoundError extends APIError { override name = 'NotFoundError'; }
export class ConflictError extends APIError { override name = 'ConflictError'; }
export class RateLimitError extends APIError { override name = 'RateLimitError'; }
export class InternalServerError extends APIError { override name = 'InternalServerError'; }

export class APIConnectionError extends PodcastDataAPIError {
  override name = 'APIConnectionError';

  constructor(cause?: Error, message = 'Could not connect to PodcastDataAPI.') {
    super(message, cause === undefined ? undefined : { cause });
  }
}

export class APITimeoutError extends APIConnectionError {
  override name = 'APITimeoutError';

  constructor() {
    super(undefined, 'The request timed out.');
  }
}

export const errorFromResponse = (status: number, body: ErrorBody | null, headers: Headers): APIError => {
  switch (status) {
    case 400: return new BadRequestError(status, body, headers);
    case 401: return new AuthenticationError(status, body, headers);
    case 403: return new PermissionDeniedError(status, body, headers);
    case 404: return new NotFoundError(status, body, headers);
    case 409: return new ConflictError(status, body, headers);
    case 429: return new RateLimitError(status, body, headers);
    default: return status >= 500 ? new InternalServerError(status, body, headers) : new APIError(status, body, headers);
  }
};
