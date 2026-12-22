import { createHash } from 'node:crypto';
import type { CookieOptions, Request, Response } from 'express';

export function discussionCookieName(token: string): string {
  return `af_chat_${createHash('sha256').update(token).digest('hex').slice(0, 16)}`;
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.cookie;
  if (!header) {
    return null;
  }
  for (const part of header.split(';')) {
    const [rawName, ...rest] = part.trim().split('=');
    if (rawName === name) {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

export function discussionCookieOptions(ttlHours: number): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'none',
    secure: true,
    path: '/',
    maxAge: Math.max(ttlHours, 1) * 60 * 60 * 1000,
  };
}

export function setDiscussionCookie(
  response: Response,
  token: string,
  discussionId: string,
  ttlHours: number,
): void {
  response.cookie(discussionCookieName(token), discussionId, discussionCookieOptions(ttlHours));
}
