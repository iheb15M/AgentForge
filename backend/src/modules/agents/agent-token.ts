import { createHmac, randomBytes } from 'node:crypto';

export function createAgentToken(secret: string): string {
  const digest = createHmac('sha256', secret).update(randomBytes(32)).digest();
  return digest.toString('base64url');
}
