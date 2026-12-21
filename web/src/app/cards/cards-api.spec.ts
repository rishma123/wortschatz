import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CardsApi } from './cards-api';
import { environment } from '../../environments/environment';

describe('CardsApi.list', () => {
  const url = `${environment.apiUrl}/cards`;
  let api: CardsApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(CardsApi);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify()); // fails if any unexpected request was made

  it('sends no type param when called without a type', () => {
    api.list().subscribe();
    const req = http.expectOne(url); // matches the full URL, so ?type=… would not match
    expect(req.request.params.has('type')).toBe(false);
    req.flush([]);
  });

  it('sends ?type=noun when given a type', () => {
    api.list('noun').subscribe();
    http.expectOne(`${url}?type=noun`).flush([]);
  });

  it('sends sort parameters', () => {
    api.list(undefined, 'oldest').subscribe();
    http.expectOne(`${url}?sort=oldest`).flush([]);

    api.list('noun', 'az').subscribe();
    http.expectOne(`${url}?type=noun&sort=az`).flush([]);
  });
});
