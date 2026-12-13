import type { ApiErrorBody } from '@yodina/shared';

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message?: string,
    public fields?: Record<string, string>,
  ) {
    super(message ?? code);
  }
}

export const badRequest = (code = 'bad_request', fields?: Record<string, string>) =>
  new HttpError(400, code, 'Invalid request', fields);
export const unauthorized = () => new HttpError(401, 'unauthorized', 'Authentication required');
export const forbidden = (code = 'forbidden') => new HttpError(403, code, 'Forbidden');
export const notFound = () => new HttpError(404, 'not_found', 'Not found');
export const tooManyRequests = () => new HttpError(429, 'rate_limited', 'Too many requests');

export function errorBody(err: HttpError): ApiErrorBody {
  return {
    error: {
      code: err.code,
      message: err.message,
      ...(err.fields ? { fields: err.fields } : {}),
    },
  };
}
