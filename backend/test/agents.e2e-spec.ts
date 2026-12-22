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

describe('agents', () => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = await createTestApp();
    testApp.storage.deleteStoredObject = async () => undefined;
  });

  afterEach(async () => {
    await closeTestApp(testApp);
  });

  async function attachKnowledge(
    headers: Record<string, string>,
    agentId: number,
    userId: number,
    overrides: Record<string, unknown> = {},
  ) {
    return api(testApp.app)
      .post(`/agents/${agentId}/knowledge`)
      .set(headers)
      .send({
        filename: 'notes.md',
        content_type: 'text/markdown',
        file_url: knowledgeUrl(userId),
        size_bytes: 128,
        ...overrides,
      });
  }

  it('lets the owner create, list, and keep the token', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const created = await api(testApp.app).post('/agents').set(headers).send(agentBody());
    expect(created.status).toBe(201);
    expect(created.body.token).toBeTruthy();
    expect(created.body.user_id).toBeUndefined();
    expect(created.body.status).toBe('pending');

    const listed = await api(testApp.app).get('/agents').set(headers);
    expect(listed.status).toBe(200);
    expect(listed.body[0].id).toBe(created.body.id);
    expect(listed.body[0].token).toBe(created.body.token);

    const updated = await api(testApp.app)
      .patch(`/agents/${created.body.id}`)
      .set(headers)
      .send({ name: 'Forge Two' });
    expect(updated.status).toBe(200);
    expect(updated.body.name).toBe('Forge Two');
    expect(updated.body.token).toBe(created.body.token);
    expect(updated.body.status).toBe('pending');
  });

  it('keeps a new agent pending and lets the owner change status', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const created = await api(testApp.app)
      .post('/agents')
      .set(headers)
      .send(agentBody({ status: 'active' }));
    expect(created.body.status).toBe('pending');

    const activated = await api(testApp.app)
      .patch(`/agents/${created.body.id}`)
      .set(headers)
      .send({ status: 'active' });
    expect(activated.status).toBe(200);
    expect(activated.body.status).toBe('active');

    const paused = await api(testApp.app)
      .patch(`/agents/${created.body.id}`)
      .set(headers)
      .send({ status: 'paused' });
    expect(paused.body.status).toBe('paused');
  });

  it('creates unique tokens', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const first = await api(testApp.app).post('/agents').set(headers).send(agentBody({ name: 'One' }));
    const second = await api(testApp.app).post('/agents').set(headers).send(agentBody({ name: 'Two' }));
    expect(first.body.token).not.toBe(second.body.token);
  });

  it('hides another user agent behind 404', async () => {
    await register(testApp.app, 'ada@example.com');
    await register(testApp.app, 'grace@example.com', 'supersecret', 'Grace Hopper');
    const ada = await authHeader(testApp.app, 'ada@example.com');
    const grace = await authHeader(testApp.app, 'grace@example.com');
    const agentId = (await api(testApp.app).post('/agents').set(ada).send(agentBody())).body.id;

    expect((await api(testApp.app).get('/agents').set(grace)).body).toEqual([]);
    expect((await api(testApp.app).get(`/agents/${agentId}`).set(grace)).status).toBe(404);
    expect((await api(testApp.app).patch(`/agents/${agentId}`).set(grace).send({ name: 'Taken' })).status).toBe(
      404,
    );
    expect(
      (
        await api(testApp.app)
          .delete(`/agents/${agentId}`)
          .set(grace)
          .send({ password: 'supersecret' })
      ).status,
    ).toBe(404);
    expect((await api(testApp.app).get(`/agents/${agentId}`).set(ada)).body.name).toBe('Forge');
  });

  it('requires the account password to delete', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const agentId = (await api(testApp.app).post('/agents').set(headers).send(agentBody())).body.id;
    const rejected = await api(testApp.app)
      .delete(`/agents/${agentId}`)
      .set(headers)
      .send({ password: 'wrong-password' });
    expect(rejected.status).toBe(401);
    expect((await api(testApp.app).get(`/agents/${agentId}`).set(headers)).status).toBe(200);

    const deleted = await api(testApp.app)
      .delete(`/agents/${agentId}`)
      .set(headers)
      .send({ password: 'supersecret' });
    expect(deleted.status).toBe(204);
    expect((await api(testApp.app).get(`/agents/${agentId}`).set(headers)).status).toBe(404);
  });

  it('rejects missing auth', async () => {
    expect((await api(testApp.app).get('/agents')).status).toBe(401);
    expect((await api(testApp.app).post('/agents').send(agentBody())).status).toBe(401);
  });

  it('rejects a foreign image URL', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const rejected = await api(testApp.app)
      .post('/agents')
      .set(headers)
      .send(agentBody({ image_url: 'http://localhost:9000/agents/users/999/other.png' }));
    expect(rejected.status).toBe(422);
  });

  it('returns an owned image upload link', async () => {
    testApp.storage.createImageUpload = async (userId, contentType) => {
      expect(contentType).toBe('image/png');
      return ['http://localhost:9000/upload', `http://localhost:9000/agents/users/${userId}/abc.png`];
    };
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const response = await api(testApp.app)
      .post('/agents/uploads')
      .set(headers)
      .send({ content_type: 'image/png' });
    expect(response.status).toBe(200);
    expect(response.body.upload_url).toBe('http://localhost:9000/upload');
    expect(response.body.image_url).toContain('/users/');
  });

  it('returns public embed fields without auth', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const created = (await api(testApp.app).post('/agents').set(headers).send(agentBody())).body;
    const publicAgent = await api(testApp.app).get(`/embed/agents/${created.token}`);
    expect(publicAgent.status).toBe(200);
    expect(publicAgent.body).toEqual({
      name: 'Forge',
      description: 'Answers product questions.',
      tone: 'Friendly',
      persona: 'Customer Support',
      response_length: 'Balanced',
      languages: ['English'],
      theme_color: '#E1FF4E',
      image_url: null,
      status: 'pending',
    });
  });

  it('returns 404 for an unknown embed token', async () => {
    expect((await api(testApp.app).get('/embed/agents/not-a-real-token')).status).toBe(404);
  });

  it('saves the token on the agent row', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const created = (await api(testApp.app).post('/agents').set(headers).send(agentBody())).body;
    const dataSource = new DataSource(buildDataSourceOptions());
    await dataSource.initialize();
    const rows = await dataSource.query('SELECT token, tone_id, persona_id, response_length FROM agents WHERE id = $1', [
      created.id,
    ]);
    await dataSource.destroy();
    expect(rows[0].token).toBe(created.token);
    expect(rows[0].tone_id).toBeTruthy();
    expect(rows[0].persona_id).toBeTruthy();
    expect(rows[0].response_length).toBe('Balanced');
  });

  it('returns default catalog fields', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const created = await api(testApp.app).post('/agents').set(headers).send(agentBody());
    expect(created.body.tone).toBe('Friendly');
    expect(created.body.persona).toBe('Customer Support');
    expect(created.body.response_length).toBe('Balanced');
    expect(created.body.languages).toEqual(['English']);
  });

  it('rejects unknown catalog values', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    expect((await api(testApp.app).post('/agents').set(headers).send(agentBody({ tone: 'Concise' }))).status).toBe(
      422,
    );
    expect(
      (await api(testApp.app).post('/agents').set(headers).send(agentBody({ persona: 'Helpful Support' }))).status,
    ).toBe(422);
    expect(
      (await api(testApp.app).post('/agents').set(headers).send(agentBody({ response_length: 'Long' }))).status,
    ).toBe(422);
    expect(
      (await api(testApp.app).post('/agents').set(headers).send(agentBody({ languages: ['Spanish'] }))).status,
    ).toBe(422);
  });

  it('requires at least one language', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    expect((await api(testApp.app).post('/agents').set(headers).send(agentBody({ languages: [] }))).status).toBe(
      422,
    );
    const agent = (await api(testApp.app).post('/agents').set(headers).send(agentBody())).body;
    expect(
      (await api(testApp.app).patch(`/agents/${agent.id}`).set(headers).send({ languages: [] })).status,
    ).toBe(422);
  });

  it('allows more than one language', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const created = await api(testApp.app)
      .post('/agents')
      .set(headers)
      .send(agentBody({ languages: ['English', 'French'], response_length: 'Detailed' }));
    expect(created.status).toBe(201);
    expect(created.body.languages).toEqual(['English', 'French']);
    const updated = await api(testApp.app)
      .patch(`/agents/${created.body.id}`)
      .set(headers)
      .send({ languages: ['Arabic'], tone: 'Direct' });
    expect(updated.body.languages).toEqual(['Arabic']);
    expect(updated.body.tone).toBe('Direct');
  });

  it('seeds catalog rows', async () => {
    const dataSource = new DataSource(buildDataSourceOptions());
    await dataSource.initialize();
    const tones = new Set((await dataSource.query('SELECT name FROM tones')).map((row: { name: string }) => row.name));
    const personas = new Set(
      (await dataSource.query('SELECT name FROM personas')).map((row: { name: string }) => row.name),
    );
    const languages = new Set(
      (await dataSource.query('SELECT name FROM languages')).map((row: { name: string }) => row.name),
    );
    await dataSource.destroy();
    expect(tones).toEqual(new Set(['Friendly', 'Professional', 'Direct', 'Enthusiastic']));
    expect(personas).toEqual(
      new Set(['Customer Support', 'Sales Specialist', 'Technical Guide', 'Onboarding Coach']),
    );
    expect(languages).toEqual(new Set(['English', 'French', 'Arabic']));
  });

  it('returns an owned knowledge upload link', async () => {
    testApp.storage.createKnowledgeUpload = async (userId, contentType) => {
      expect(contentType).toBe('text/markdown');
      return ['http://localhost:9000/upload', knowledgeUrl(userId, 'abc.md')];
    };
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const userId = (await api(testApp.app).get('/auth/me').set(headers)).body.id as number;
    const response = await api(testApp.app)
      .post('/agents/knowledge/uploads')
      .set(headers)
      .send({ content_type: 'text/markdown' });
    expect(response.status).toBe(200);
    expect(response.body.file_url).toBe(knowledgeUrl(userId, 'abc.md'));
  });

  it('lets the owner attach, list, and delete knowledge files', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const userId = (await api(testApp.app).get('/auth/me').set(headers)).body.id as number;
    const agentId = (await api(testApp.app).post('/agents').set(headers).send(agentBody())).body.id;
    const created = await attachKnowledge(headers, agentId, userId);
    expect(created.status).toBe(201);
    expect(created.body.filename).toBe('notes.md');
    const extra = await attachKnowledge(headers, agentId, userId, {
      filename: 'more.md',
      file_url: knowledgeUrl(userId, 'more.md'),
    });
    expect(extra.status).toBe(201);
    const listed = await api(testApp.app).get(`/agents/${agentId}/knowledge`).set(headers);
    expect(listed.body[0].id).toBe(created.body.id);
    expect((await api(testApp.app).delete(`/agents/${agentId}/knowledge/${created.body.id}`).set(headers)).status).toBe(
      204,
    );
    expect((await api(testApp.app).get(`/agents/${agentId}/knowledge`).set(headers)).body).toHaveLength(1);
    expect((await api(testApp.app).delete(`/agents/${agentId}/knowledge/${extra.body.id}`).set(headers)).status).toBe(
      422,
    );
  });

  it('lets the owner attach text and pdf knowledge files', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const userId = (await api(testApp.app).get('/auth/me').set(headers)).body.id as number;
    const agentId = (await api(testApp.app).post('/agents').set(headers).send(agentBody())).body.id;
    expect(
      (
        await attachKnowledge(headers, agentId, userId, {
          filename: 'notes.txt',
          content_type: 'text/plain',
          file_url: knowledgeUrl(userId, 'notes.txt'),
        })
      ).status,
    ).toBe(201);
    expect(
      (
        await attachKnowledge(headers, agentId, userId, {
          filename: 'guide.pdf',
          content_type: 'application/pdf',
          file_url: knowledgeUrl(userId, 'guide.pdf'),
        })
      ).status,
    ).toBe(201);
  });

  it('hides another user knowledge files behind 404', async () => {
    await register(testApp.app, 'ada@example.com');
    await register(testApp.app, 'grace@example.com', 'supersecret', 'Grace Hopper');
    const ada = await authHeader(testApp.app, 'ada@example.com');
    const grace = await authHeader(testApp.app, 'grace@example.com');
    const userId = (await api(testApp.app).get('/auth/me').set(ada)).body.id as number;
    const agentId = (await api(testApp.app).post('/agents').set(ada).send(agentBody())).body.id;
    const fileId = (await attachKnowledge(ada, agentId, userId)).body.id;
    expect((await api(testApp.app).get(`/agents/${agentId}/knowledge`).set(grace)).status).toBe(404);
    expect((await attachKnowledge(grace, agentId, userId)).status).toBe(404);
    expect((await api(testApp.app).delete(`/agents/${agentId}/knowledge/${fileId}`).set(grace)).status).toBe(404);
  });

  it('rejects a disallowed knowledge content type', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    expect(
      (await api(testApp.app).post('/agents/knowledge/uploads').set(headers).send({ content_type: 'image/png' }))
        .status,
    ).toBe(422);
  });

  it('rejects a foreign knowledge URL', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const agentId = (await api(testApp.app).post('/agents').set(headers).send(agentBody())).body.id;
    expect((await attachKnowledge(headers, agentId, 999, { file_url: knowledgeUrl(999) })).status).toBe(422);
  });

  it('rejects a knowledge URL as an agent image', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const userId = (await api(testApp.app).get('/auth/me').set(headers)).body.id as number;
    expect(
      (await api(testApp.app).post('/agents').set(headers).send(agentBody({ image_url: knowledgeUrl(userId) })))
        .status,
    ).toBe(422);
  });

  it('does not include knowledge files on the public embed', async () => {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const userId = (await api(testApp.app).get('/auth/me').set(headers)).body.id as number;
    const created = (await api(testApp.app).post('/agents').set(headers).send(agentBody())).body;
    await attachKnowledge(headers, created.id, userId);
    const publicAgent = await api(testApp.app).get(`/embed/agents/${created.token}`);
    expect(publicAgent.body.knowledge).toBeUndefined();
    expect(publicAgent.body.knowledge_files).toBeUndefined();
    expect(publicAgent.body.file_url).toBeUndefined();
  });
});
