import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ClaimsApi, parseMetadata } from './claims-api';

describe('parseMetadata', () => {
  it('parses key=value lines and ignores blanks and keyless lines', () => {
    expect(parseMetadata('invoiceId=F-9\n\n=oops\nuserEmail = a@b.c \nnoequals')).toEqual({
      invoiceId: 'F-9',
      userEmail: 'a@b.c',
    });
  });

  it('keeps additional equals signs in the value', () => {
    expect(parseMetadata('q=a=b')).toEqual({ q: 'a=b' });
  });
});

describe('ClaimsApi', () => {
  it('posts the claim to /api/claims', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    const request = { customerId: 'c1', customerTier: 'STANDARD' as const, text: 'hi', metadata: {} };

    TestBed.inject(ClaimsApi).submit(request).subscribe();

    const call = http.expectOne('/api/claims');
    expect(call.request.method).toBe('POST');
    expect(call.request.body).toEqual(request);
    http.verify();
  });
});
