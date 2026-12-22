import { Injectable } from '@nestjs/common';
import { loadEnv, type AppEnv } from './env.js';

@Injectable()
export class AppConfigService {
  private env: AppEnv = loadEnv();

  reload(): void {
    this.env = loadEnv();
  }

  get values(): AppEnv {
    return this.env;
  }
}
