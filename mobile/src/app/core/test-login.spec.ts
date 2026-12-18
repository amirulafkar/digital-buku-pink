import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { isTestSession, testLoginInterceptor } from './test-login';

describe('test sign-in (mother app)', () => {
  let http: HttpClient;
  let ctl: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(withInterceptors([testLoginInterceptor])), provideHttpClientTesting()] });
    http = TestBed.inject(HttpClient);
    ctl = TestBed.inject(HttpTestingController);
  });
  afterEach(() => { http.post('/api/v1/auth/logout', {}).subscribe({ error: () => undefined }); ctl.match(() => true); TestBed.resetTestingModule(); });

  it('passes real logins and a wrong password through to the API', () => {
    http.post('/api/v1/auth/login', { identifier: '0100000001', password: 'secret123' }).subscribe();
    http.post('/api/v1/auth/login', { identifier: 'test', password: 'nope' }).subscribe();
    expect(ctl.match('/api/v1/auth/login').length).toBe(2);
    expect(isTestSession()).toBe(false);
  });

  it('signs in as Siti (demo) with no API call and serves the book and check-in', async () => {
    const r = await firstValueFrom(http.post<{ role: string }>('/api/v1/auth/login', { identifier: ' test ', password: 'test' }));
    expect(r.role).toBe('patient');
    expect(isTestSession()).toBe(true);
    const me = await firstValueFrom(http.get<{ displayName: string }>('/api/v1/me'));
    expect(me.displayName).toBe('Siti (demo)');
    const before = await firstValueFrom(http.get<{ queueNo: string | null }>('/api/v1/queue/me'));
    expect(before.queueNo).toBeNull();
    await firstValueFrom(http.post('/api/v1/checkins', { token: 'x', idempotencyKey: 'k' }));
    const after = await firstValueFrom(http.get<{ queueNo: string | null }>('/api/v1/queue/me'));
    expect(after.queueNo).toBe('A008');
    await firstValueFrom(http.post('/api/v1/children/k1/milestones', { itemCode: 'roll', achievedOn: '2025-07-01' }));
    const child = await firstValueFrom(http.get<{ milestones: { itemCode: string }[] }>('/api/v1/children/k1'));
    expect(child.milestones.map(m => m.itemCode)).toContain('roll');
    ctl.expectNone(() => true);
  });

  it('logout ends the test session and later calls reach the API again', async () => {
    await firstValueFrom(http.post('/api/v1/auth/login', { identifier: 'test', password: 'test' }));
    await firstValueFrom(http.post('/api/v1/auth/logout', {}));
    expect(isTestSession()).toBe(false);
    http.get('/api/v1/me').subscribe();
    expect(ctl.match('/api/v1/me').length).toBe(1);
  });
});
