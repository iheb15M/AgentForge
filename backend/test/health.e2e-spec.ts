import { closeTestApp, createTestApp, api, type TestApp } from './helpers.js';

describe('health', () => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = await createTestApp();
  });

  afterEach(async () => {
    await closeTestApp(testApp);
  });

  it('returns ok when the database is reachable', async () => {
    const response = await api(testApp.app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('returns 503 when Redis is unavailable', async () => {
    testApp.redis.ping = async () => false;
    const response = await api(testApp.app).get('/health');
    expect(response.status).toBe(503);
    expect(response.body.detail).toBe('Redis unavailable');
  });

  it('returns 503 when the LLM is unavailable', async () => {
    testApp.llm.checkChatHealth = async () => false;
    const response = await api(testApp.app).get('/health');
    expect(response.status).toBe(503);
    expect(response.body.detail).toBe('LLM unavailable');
  });

  it('lists health and auth in OpenAPI', async () => {
    const response = await api(testApp.app).get('/openapi.json');
    expect(response.status).toBe(200);
    expect(response.body.info.title).toBe('AgentForge API');
    expect(response.body.paths['/health']).toBeTruthy();
    expect(response.body.paths['/auth/login']).toBeTruthy();
    expect(response.body.paths['/auth/me']).toBeTruthy();
  });
});
