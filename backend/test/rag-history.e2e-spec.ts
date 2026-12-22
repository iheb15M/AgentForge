import { DataSource } from 'typeorm';
import { discussionCookieName } from '../src/modules/chat/cookie.js';
import { buildDataSourceOptions } from '../src/database/data-source-options.js';
import {
  agentBody,
  api,
  authHeader,
  closeTestApp,
  createTestApp,
  register,
  type TestApp,
} from './helpers.js';

describe('rag chat history', () => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = await createTestApp();
  });

  afterEach(async () => {
    await closeTestApp(testApp);
  });

  async function createActiveAgent() {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const created = (await api(testApp.app).post('/agents').set(headers).send(agentBody())).body;
    await api(testApp.app).patch(`/agents/${created.id}`).set(headers).send({ status: 'active' });
    return { created, headers };
  }

  function cookieHeader(token: string, discussionId: string): string {
    return `${discussionCookieName(token)}=${discussionId}`;
  }

  function discussionIdFrom(response: { headers: Record<string, unknown> }, token: string): string {
    const raw = response.headers['set-cookie'];
    const cookies = Array.isArray(raw) ? raw : typeof raw === 'string' ? [raw] : [];
    const name = discussionCookieName(token);
    const match = cookies.map(String).find((cookie) => cookie.startsWith(`${name}=`));
    if (!match) {
      throw new Error('Discussion cookie was not set');
    }
    return match.slice(name.length + 1).split(';')[0];
  }

  it('retrieves stored chunks for the chat reply', async () => {
    const { created } = await createActiveAgent();
    const embedding = Array.from({ length: 2560 }, () => 0.01);
    const dataSource = new DataSource(buildDataSourceOptions());
    await dataSource.initialize();
    await dataSource.query(
      `
        INSERT INTO agent_knowledge_chunks
          (agent_id, token, file_id, category, title, content, embedding)
        VALUES ($1, $2, NULL, $3, $4, $5, $6::vector)
      `,
      [created.id, created.token, 'Shipping', 'Delivery time', 'Orders ship in two days.', `[${embedding.join(',')}]`],
    );
    await dataSource.destroy();

    testApp.llm.embedTexts = async () => [embedding];
    testApp.chat.completeChat = async (turn) => {
      expect(turn.knowledge?.[0]?.content).toBe('Orders ship in two days.');
      expect(turn.knowledge?.[0]?.category).toBe('Shipping');
      return 'Orders ship in two days.';
    };

    const response = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: 'How long does shipping take?' });
    expect(response.status).toBe(200);
    expect(response.body.reply).toBe('Orders ship in two days.');
  });

  it('continues the same discussion from the cookie and starts a new one on request', async () => {
    const { created, headers } = await createActiveAgent();
    testApp.chat.completeChat = async (turn) => `Echo: ${turn.message}`;

    const first = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: 'Where is my order?' });
    expect(first.status).toBe(200);
    const discussionId = discussionIdFrom(first, created.token);

    const second = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .set('Cookie', cookieHeader(created.token, discussionId))
      .send({ message: 'Can you check again?' });
    expect(discussionIdFrom(second, created.token)).toBe(discussionId);

    const restored = await api(testApp.app)
      .get(`/embed/agents/${created.token}/chat`)
      .set('Cookie', cookieHeader(created.token, discussionId));
    expect(restored.body.discussion_id).toBe(discussionId);
    expect(restored.body.messages.map((message: { content: string }) => message.content)).toEqual([
      'Where is my order?',
      'Echo: Where is my order?',
      'Can you check again?',
      'Echo: Can you check again?',
    ]);

    const started = await api(testApp.app).post(`/embed/agents/${created.token}/chat/new`);
    const nextId = discussionIdFrom(started, created.token);
    expect(nextId).not.toBe(discussionId);

    const history = await api(testApp.app).get(`/agents/${created.id}/chats`).set(headers);
    expect(history.status).toBe(200);
    expect(history.body).toHaveLength(2);
  });

  it('starts a new discussion after the inactivity window', async () => {
    const { created } = await createActiveAgent();
    testApp.chat.completeChat = async () => 'Still here.';
    const first = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: 'Where is my order?' });
    const discussionId = discussionIdFrom(first, created.token);

    const dataSource = new DataSource(buildDataSourceOptions());
    await dataSource.initialize();
    await dataSource.query(
      `UPDATE chat_discussions SET last_message_at = now() - interval '13 hours' WHERE id = $1`,
      [discussionId],
    );
    await dataSource.destroy();

    const next = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .set('Cookie', cookieHeader(created.token, discussionId))
      .send({ message: 'Hello again' });
    expect(discussionIdFrom(next, created.token)).not.toBe(discussionId);
  });

  it('allows credentialed browser chat requests through CORS', async () => {
    const response = await api(testApp.app)
      .options('/embed/agents/not-a-real-token/chat')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');
    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(response.headers['access-control-allow-credentials']).toBe('true');
    expect(String(response.headers['access-control-allow-methods'])).toContain('POST');
    expect(String(response.headers['access-control-allow-headers']).toLowerCase()).toContain('content-type');
    expect(response.headers['access-control-allow-methods']).not.toBe('*');
    expect(response.headers['access-control-allow-headers']).not.toBe('*');
  });

  it('lets the owner read history and hides another user behind 404', async () => {
    const { created, headers } = await createActiveAgent();
    testApp.chat.completeChat = async () => 'Your order is being packed.';
    const chat = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: 'Where is my order?' });
    const discussionId = discussionIdFrom(chat, created.token);

    const listed = await api(testApp.app).get(`/agents/${created.id}/chats`).set(headers);
    expect(listed.status).toBe(200);
    expect(listed.body[0].id).toBe(discussionId);

    const detail = await api(testApp.app)
      .get(`/agents/${created.id}/chats/${discussionId}`)
      .set(headers);
    expect(detail.status).toBe(200);
    expect(detail.body.messages).toHaveLength(2);

    await register(testApp.app, 'grace@example.com', 'supersecret', 'Grace Hopper');
    const grace = await authHeader(testApp.app, 'grace@example.com');
    expect((await api(testApp.app).get(`/agents/${created.id}/chats`).set(grace)).status).toBe(404);
    expect(
      (await api(testApp.app).get(`/agents/${created.id}/chats/${discussionId}`).set(grace)).status,
    ).toBe(404);
  });
});
