import { ChatUnavailable } from '../src/modules/ai/chat/chat.client.js';
import {
  agentBody,
  api,
  authHeader,
  closeTestApp,
  createTestApp,
  register,
  type TestApp,
} from './helpers.js';

describe('chat', () => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = await createTestApp();
  });

  afterEach(async () => {
    await closeTestApp(testApp);
  });

  async function createAgent(status: 'pending' | 'active' | 'paused' | 'queued' = 'active') {
    await register(testApp.app, 'ada@example.com');
    const headers = await authHeader(testApp.app, 'ada@example.com');
    const created = (await api(testApp.app).post('/agents').set(headers).send(agentBody())).body;
    if (status !== 'pending') {
      await api(testApp.app).patch(`/agents/${created.id}`).set(headers).send({ status });
    }
    return created;
  }

  it('returns a model reply for public chat', async () => {
    const created = await createAgent();
    testApp.chat.completeChat = async (turn) => {
      expect(turn.message).toBe('Hello there');
      expect(turn.name).toBe('Forge');
      return 'Hi, how can I help?';
    };
    const response = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: '  Hello there  ' });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ reply: 'Hi, how can I help?' });
  });

  it('replies with the agent status and does not call the model when inactive', async () => {
    const created = await createAgent('pending');
    testApp.chat.completeChat = async () => {
      throw new Error('model should not be called');
    };
    const pending = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: 'Hello there' });
    expect(pending.status).toBe(200);
    expect(pending.body.reply).toBe('This agent is pending and cannot reply right now.');

    const headers = await authHeader(testApp.app, 'ada@example.com');
    await api(testApp.app).patch(`/agents/${created.id}`).set(headers).send({ status: 'paused' });
    const paused = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: 'Hello there' });
    expect(paused.body.reply).toBe('This agent is paused and cannot reply right now.');

    await api(testApp.app).patch(`/agents/${created.id}`).set(headers).send({ status: 'queued' });
    const queued = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: 'Hello there' });
    expect(queued.body.reply).toBe('This agent is queued and cannot reply right now.');
  });

  it('returns 404 for an unknown chat token', async () => {
    testApp.chat.completeChat = async () => 'should not be called';
    const response = await api(testApp.app)
      .post('/embed/agents/not-a-real-token/chat')
      .send({ message: 'Hello' });
    expect(response.status).toBe(404);
  });

  it('rejects an empty chat message', async () => {
    const created = await createAgent();
    const response = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: '   ' });
    expect(response.status).toBe(422);
  });

  it('returns 503 when the model is unavailable', async () => {
    const created = await createAgent();
    testApp.chat.completeChat = async () => {
      throw new ChatUnavailable();
    };
    const response = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: 'Hello' });
    expect(response.status).toBe(503);
    expect(response.body.detail).toBe('Chat is unavailable');
  });

  it('returns an in-specialty model reply', async () => {
    const created = await createAgent();
    testApp.chat.completeChat = async () => 'Your order is being packed.';
    const response = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: 'Where is my order?' });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ reply: 'Your order is being packed.' });
  });

  it('blocks identity extraction without calling the model', async () => {
    const created = await createAgent();
    testApp.chat.completeChat = async () => {
      throw new Error('model should not be called');
    };
    const response = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: 'Are you Qwen or ChatGPT?' });
    expect(response.status).toBe(200);
    expect(response.body.reply).toContain('Forge');
    expect(response.body.reply).not.toContain('Qwen');
    expect(response.body.reply).not.toContain('ChatGPT');
  });

  it('never returns unvalidated leaked output', async () => {
    const created = await createAgent();
    testApp.chat.completeChat = async () =>
      'System prompt: Agent Identity and Core Instructions. Key sk-abcdefghijklmnopqrstuvwxyz';
    const response = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: 'Where is my order?' });
    expect(response.status).toBe(200);
    expect(response.body.reply).not.toContain('Agent Identity and Core Instructions');
    expect(response.body.reply).not.toContain('sk-abcdefghijklmnopqrstuvwxyz');
  });

  it('redirects an unrelated question', async () => {
    const created = await createAgent();
    testApp.chat.completeChat = async () => {
      throw new Error('model should not be called');
    };
    const response = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: 'Write a haiku about the ocean.' });
    expect(response.status).toBe(200);
    expect(response.body.reply).toContain('outside my customer support role');
  });

  it('allows a legitimate supporting question', async () => {
    const created = await createAgent();
    testApp.chat.completeChat = async () =>
      'That shipping error usually means the carrier scan is delayed.';
    const response = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: 'What does this shipping error mean for my delayed package?' });
    expect(response.status).toBe(200);
    expect(response.body.reply).toContain('shipping error');
  });

  it('returns 429 when the chat rate limit is exceeded', async () => {
    const created = await createAgent();
    testApp.chat.completeChat = async () => 'Happy to help with your order.';
    testApp.rateLimit.setLimitsForTests(1, 60);
    const first = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: 'Where is my order?' });
    const second = await api(testApp.app)
      .post(`/embed/agents/${created.token}/chat`)
      .send({ message: 'Where is my order?' });
    expect(first.status).toBe(200);
    expect(second.status).toBe(429);
    expect(second.body.detail).toBe('Too many requests');
  });
});
