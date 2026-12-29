import { HttpErrorResponse } from '@angular/common/http';
import { ERRORS, ErrorAction } from './labels.es';

export interface FriendlyError {
  status: number;
  forbidden: boolean;
  title: string;
  message: string;
}

/** Maps an HTTP failure to a Spanish message. The API error body is never shown. */
export function describeError(error: unknown, action: ErrorAction): FriendlyError {
  const status = error instanceof HttpErrorResponse ? error.status : -1;
  if (status === 401) {
    return action === 'signIn'
      ? { status, forbidden: false, title: ERRORS.invalidCredentialsTitle, message: ERRORS.invalidCredentialsMessage }
      : { status, forbidden: false, title: ERRORS.sessionExpiredTitle, message: ERRORS.sessionExpiredMessage };
  }
  if (status === 403) {
    return { status, forbidden: true, title: ERRORS.forbiddenTitle, message: ERRORS.forbiddenMessage(action) };
  }
  if (status === 404) {
    return { status, forbidden: false, title: ERRORS.notFoundTitle, message: ERRORS.notFoundMessage };
  }
  if (status === 502) {
    return { status, forbidden: false, title: ERRORS.badGatewayTitle, message: ERRORS.badGatewayMessage };
  }
  if (status === 0) {
    return { status, forbidden: false, title: ERRORS.networkTitle, message: ERRORS.networkMessage };
  }
  return { status, forbidden: false, title: ERRORS.genericTitle, message: ERRORS.genericMessage(status) };
}
