import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../../../config/app-config.service.js';

const WINDOW_MS = 60_000;

@Injectable()
export class RateLimitService {
  private readonly hits = new Map<string, number[]>();
  private tokenLimit: number | null = null;
  private ipLimit: number | null = null;

  constructor(private readonly config: AppConfigService) {}

  reset(): void {
    this.hits.clear();
  }

  setLimitsForTests(tokenLimit: number, ipLimit: number): void {
    this.tokenLimit = tokenLimit;
    this.ipLimit = ipLimit;
  }

  allowChatRequest(token: string, clientIp: string): boolean {
    const now = Date.now();
    const env = this.config.values;
    const tokenOk = this.allow(
      `token:${token}`,
      this.tokenLimit ?? env.chatRateLimitPerMinute,
      now,
    );
    const ipOk = this.allow(`ip:${clientIp}`, this.ipLimit ?? env.chatRateLimitIpPerMinute, now);
    return tokenOk && ipOk;
  }

  private allow(key: string, limit: number, now: number): boolean {
    const bucket = this.hits.get(key) ?? [];
    const cutoff = now - WINDOW_MS;
    const fresh = bucket.filter((stamp) => stamp > cutoff);
    if (fresh.length >= limit) {
      this.hits.set(key, fresh);
      return false;
    }
    fresh.push(now);
    this.hits.set(key, fresh);
    return true;
  }
}
