import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

describe('ApiService', () => {
  let api: ApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { getToken: () => 'fake-id-token' } },
      ],
    });
    api = TestBed.inject(ApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('sends GET requests to the API base URL with the auth token attached', () => {
    api.get('/barbers/123/qr').subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/barbers/123/qr`);
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe('fake-id-token');
    req.flush({ success: true, data: {} });
  });

  it('sends POST requests with the given body', () => {
    const body = { barberId: 'b1', date: '2026-07-01', time: '10:00' };
    api.post('/reservations', body).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/reservations`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(body);
    req.flush({ success: true, data: {} });
  });
});
