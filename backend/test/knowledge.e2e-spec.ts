import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from '../src/database/data-source-options.js';
import {
  agentBody,
  api,
  authHeader,
  closeTestApp,
  createTestApp,
  knowledgeUrl,
  register,
  type TestApp,
} from './helpers.js';

describe('knowledge processing', () => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = await createTestApp();
    testApp.storage.deleteStoredObject = async () => undefined;
  });

  afterEach(async () => {
    await closeTestApp(testApp);
  });

  async function attachKnowledge(headers: Record<string, string>, agentId: number, userId: number) {
    return api(testApp.app)
      .post(`/agents/${agentId}/knowledge`)
      .set(headers)
      .send({
        filename: 'notes.md',
        content_type: 'text/markdown',
        file_url: knowledgeUrl(userId),
        size_bytes: 128,
      });
  }

  it('keeps create pending and rejects processing without files', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const created = await api(testApp.app).post('/agents').set(headers).send(agentBody());
    expect(created.body.status).toBe('pending');

    const processed = await api(testApp.app)
      .post(`/agents/${created.body.id}/knowledge/process`)
      .set(headers);
    expect(processed.status).toBe(422);
    expect(processed.body.detail).toBe('At least one knowledge file is required');
    expect(await testApp.queue.peekAll()).toEqual([]);
  });

  it('enqueues the agent after knowledge files are attached', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const userId = (await api(testApp.app).get('/auth/me').set(headers)).body.id as number;
    const created = (await api(testApp.app).post('/agents').set(headers).send(agentBody())).body;
    expect((await attachKnowledge(headers, created.id, userId)).status).toBe(201);

    const processed = await api(testApp.app).post(`/agents/${created.id}/knowledge/process`).set(headers);
    expect(processed.status).toBe(200);
    expect(processed.body.status).toBe('queued');
    expect(await testApp.queue.peekAll()).toEqual([{ agentId: created.id, userId, attempts: 0 }]);
  });

  it('hides another user process request behind 404', async () => {
    await register(testApp.app, 'ada@example.com');
    await register(testApp.app, 'grace@example.com', 'supersecret', 'Grace Hopper');
    const ada = await authHeader(testApp.app, 'ada@example.com');
    const grace = await authHeader(testApp.app, 'grace@example.com');
    const userId = (await api(testApp.app).get('/auth/me').set(ada)).body.id as number;
    const created = (await api(testApp.app).post('/agents').set(ada).send(agentBody())).body;
    await attachKnowledge(ada, created.id, userId);
    expect((await api(testApp.app).post(`/agents/${created.id}/knowledge/process`).set(grace)).status).toBe(404);
  });

  it('stores category chunks and marks the agent active', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const userId = (await api(testApp.app).get('/auth/me').set(headers)).body.id as number;
    const created = (await api(testApp.app).post('/agents').set(headers).send(agentBody())).body;
    await attachKnowledge(headers, created.id, userId);
    await api(testApp.app).post(`/agents/${created.id}/knowledge/process`).set(headers);

    testApp.storage.downloadObject = async () => Buffer.from('Orders ship in two days.');
    testApp.llm.completeChunking = async () =>
      JSON.stringify({
        sections: [{ category: 'Shipping', title: 'Delivery time', content: 'Orders ship in two days.' }],
      });
    testApp.llm.embedTexts = async (texts) => texts.map(() => Array.from({ length: 2560 }, () => 0.01));

    await testApp.processor.process({ agentId: created.id, userId, attempts: 0 });

    const agent = await api(testApp.app).get(`/agents/${created.id}`).set(headers);
    expect(agent.body.status).toBe('active');

    const dataSource = new DataSource(buildDataSourceOptions());
    await dataSource.initialize();
    const rows = await dataSource.query(
      'SELECT agent_id, token, category, title, content FROM agent_knowledge_chunks WHERE agent_id = $1',
      [created.id],
    );
    await dataSource.destroy();
    expect(rows).toHaveLength(1);
    expect(rows[0].agent_id).toBe(created.id);
    expect(rows[0].token).toBe(created.token);
    expect(rows[0].category).toBe('Shipping');
    expect(rows[0].title).toBe('Delivery time');
    expect(rows[0].content).toBe('Orders ship in two days.');
  });
});
