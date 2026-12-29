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

  it('returns an empty map for empty input', () => {
    expect(parseMetadata('')).toEqual({});
  });
});

describe('ClaimsApi', () => {
  let http: HttpTestingController;
  let api: ClaimsApi;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    api = TestBed.inject(ClaimsApi);
  });

  it('posts the claim to /api/claims', () => {
    const request = { customerId: 'c1', customerTier: 'STANDARD' as const, text: 'hi', metadata: {} };

    api.submit(request).subscribe();

    const call = http.expectOne('/api/claims');
    expect(call.request.method).toBe('POST');
    expect(call.request.body).toEqual(request);
    http.verify();
  });

  it('lists claims with page and size query params', () => {
    api.list(2, 25).subscribe();

    const call = http.expectOne((r) => r.url === '/api/claims');
    expect(call.request.method).toBe('GET');
    expect(call.request.params.get('page')).toBe('2');
    expect(call.request.params.get('size')).toBe('25');
    http.verify();
  });

  it('gets a claim by id', () => {
    api.get('abc-1').subscribe();

    expect(http.expectOne('/api/claims/abc-1').request.method).toBe('GET');
    http.verify();
  });
});
