import { HttpErrorResponse } from '@angular/common/http';

export interface FriendlyError {
  status: number;
  forbidden: boolean;
  title: string;
  message: string;
}

export function describeError(error: unknown, action: string): FriendlyError {
  const status = error instanceof HttpErrorResponse ? error.status : -1;
  if (status === 403) {
    return {
      status,
      forbidden: true,
      title: 'Access denied',
      message: 'Your role does not allow you to ' + action + '. Ask an administrator for access.',
    };
  }
  if (status === 404) {
    return { status, forbidden: false, title: 'Not found', message: 'We could not find what you were looking for.' };
  }
  if (status === 502) {
    return {
      status,
      forbidden: false,
      title: 'Domain service unavailable',
      message: 'The claim was stored but could not be processed (domain service unavailable).',
    };
  }
  if (status === 0) {
    return {
      status,
      forbidden: false,
      title: 'Cannot reach the server',
      message: 'The orchestrator is not reachable. Check that the backend is running.',
    };
  }
  return {
    status,
    forbidden: false,
    title: 'Something went wrong',
    message: status > 0 ? 'Unexpected error (' + status + ').' : 'Unexpected error.',
  };
}
