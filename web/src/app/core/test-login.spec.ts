import { HttpRequest, HttpResponse } from '@angular/common/http';
import { firstValueFrom, of } from 'rxjs';
import { isTestSession, testLoginInterceptor } from './test-login';

const api = 'https://api.example/api/v1';
const passed = new HttpResponse({ status: 299 });
const next = () => of(passed);
const run = (req: HttpRequest<unknown>) => firstValueFrom(testLoginInterceptor(req, next));
const login = (identifier: string, password: string) =>
  new HttpRequest('POST', `${api}/auth/login`, { identifier, password, deviceName: 'staff-web' });

describe('test sign-in', () => {
  beforeEach(() => sessionStorage.clear());

  it('sends any other sign-in to the real API', async () => {
    expect(await run(login('aini.demo', 'whatever'))).toBe(passed);
    expect(await run(login('test', 'wrong'))).toBe(passed);
    expect(isTestSession()).toBe(false);
  });

  it('signs in test/test as a nurse without calling the API', async () => {
    const r = await run(login('test', 'test')) as HttpResponse<{ role: string }>;
    expect(r).not.toBe(passed);
    expect(r.body?.role).toBe('nurse');
    expect(isTestSession()).toBe(true);
    const q = await run(new HttpRequest('GET', `${api}/staff/queue`)) as HttpResponse<{ entries: unknown[] }>;
    expect(q.body?.entries.length).toBeGreaterThan(0);
  });

  it('leaves real sessions alone and ends the test session on sign-out', async () => {
    expect(await run(new HttpRequest('GET', `${api}/staff/queue`))).toBe(passed);
    await run(login('test', 'test'));
    await run(new HttpRequest('POST', `${api}/auth/logout`, {}));
    expect(isTestSession()).toBe(false);
    expect(await run(new HttpRequest('GET', `${api}/staff/queue`))).toBe(passed);
  });
});
