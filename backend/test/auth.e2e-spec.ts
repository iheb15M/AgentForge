import { api, closeTestApp, createTestApp, login, register, type TestApp } from './helpers.js';

describe('auth', () => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = await createTestApp();
  });

  afterEach(async () => {
    await closeTestApp(testApp);
  });

  it('registers and rejects a duplicate email', async () => {
    const created = await register(testApp.app);
    expect(created.status).toBe(201);
    expect(created.body.email).toBe('ada@example.com');
    expect(created.body.name).toBe('Ada Lovelace');
    expect(created.body.password).toBeUndefined();
    expect(created.body.hashed_password).toBeUndefined();

    const duplicate = await register(testApp.app, 'Ada@Example.com');
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.detail).toBe('Email already registered');
  });

  it('logs in and rejects bad credentials', async () => {
    await register(testApp.app);
    const wrongPassword = await login(testApp.app, 'ada@example.com', 'not-the-password');
    const unknownUser = await login(testApp.app, 'missing@example.com');
    const success = await login(testApp.app);

    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(wrongPassword.body.detail).toBe(unknownUser.body.detail);
    expect(success.status).toBe(200);
    expect(success.body.token_type).toBe('bearer');
    expect(success.body.access_token).toBeTruthy();
  });

  it('rejects invalid register fields', async () => {
    expect((await register(testApp.app, 'ada@example.com', 'short')).status).toBe(422);
    expect((await register(testApp.app, 'ada@example.com', 'supersecret', '   ')).status).toBe(422);
    expect((await register(testApp.app, 'not-an-email')).status).toBe(422);
  });

  it('rejects invalid login fields', async () => {
    expect((await login(testApp.app, 'ada@example.com', 'short')).status).toBe(422);
    expect((await login(testApp.app, 'not-an-email')).status).toBe(422);
  });

  it('requires a valid token for /auth/me', async () => {
    await register(testApp.app);
    const token = (await login(testApp.app)).body.access_token as string;
    const missing = await api(testApp.app).get('/auth/me');
    const current = await api(testApp.app).get('/auth/me').set('Authorization', `Bearer ${token}`);
    expect(missing.status).toBe(401);
    expect(current.status).toBe(200);
    expect(current.body.email).toBe('ada@example.com');
    expect(current.body.hashed_password).toBeUndefined();
  });
});
