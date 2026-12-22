import { randomUUID } from 'node:crypto';
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../../config/app-config.service.js';

const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const KNOWLEDGE_EXTENSIONS: Record<string, string> = {
  'text/markdown': 'md',
  'text/plain': 'txt',
  'application/pdf': 'pdf',
};

@Injectable()
export class StorageService {
  constructor(private readonly config: AppConfigService) {}

  private publicBase(): string {
    const env = this.config.values;
    return `${env.s3PublicEndpoint.replace(/\/$/, '')}/${env.s3Bucket}`;
  }

  private client(publicEndpoint: boolean): S3Client {
    const env = this.config.values;
    return new S3Client({
      endpoint: publicEndpoint ? env.s3PublicEndpoint : env.s3Endpoint,
      region: env.s3Region,
      credentials: {
        accessKeyId: env.s3AccessKey,
        secretAccessKey: env.s3SecretKey,
      },
      forcePathStyle: true,
    });
  }

  private async presignPut(key: string, contentType: string): Promise<[string, string]> {
    const env = this.config.values;
    const uploadUrl = await getSignedUrl(
      this.client(true),
      new PutObjectCommand({
        Bucket: env.s3Bucket,
        Key: key,
        ContentType: contentType,
      }),
      { expiresIn: 300 },
    );
    return [uploadUrl, `${this.publicBase()}/${key}`];
  }

  imageBelongsToUser(imageUrl: string, userId: number): boolean {
    const prefix = `${this.publicBase()}/users/${userId}/`;
    if (!imageUrl.startsWith(prefix)) {
      return false;
    }
    const rest = imageUrl.slice(prefix.length);
    return Boolean(rest) && !rest.includes('/');
  }

  knowledgeBelongsToUser(fileUrl: string, userId: number): boolean {
    const prefix = `${this.publicBase()}/users/${userId}/knowledge/`;
    if (!fileUrl.startsWith(prefix)) {
      return false;
    }
    const rest = fileUrl.slice(prefix.length);
    return Boolean(rest) && !rest.includes('/');
  }

  async createImageUpload(userId: number, contentType: string): Promise<[string, string]> {
    const extension = IMAGE_EXTENSIONS[contentType];
    const key = `users/${userId}/${randomUUID().replaceAll('-', '')}.${extension}`;
    return this.presignPut(key, contentType);
  }

  async createKnowledgeUpload(userId: number, contentType: string): Promise<[string, string]> {
    const extension = KNOWLEDGE_EXTENSIONS[contentType];
    const key = `users/${userId}/knowledge/${randomUUID().replaceAll('-', '')}.${extension}`;
    return this.presignPut(key, contentType);
  }

  async downloadObject(fileUrl: string): Promise<Buffer> {
    const key = this.objectKey(fileUrl);
    if (!key) {
      throw new Error('Stored file URL is not in this bucket');
    }
    const env = this.config.values;
    const response = await this.client(false).send(
      new GetObjectCommand({
        Bucket: env.s3Bucket,
        Key: key,
      }),
    );
    if (!response.Body) {
      throw new Error('Stored file was empty');
    }
    return Buffer.from(await response.Body.transformToByteArray());
  }

  async deleteStoredObject(fileUrl: string): Promise<void> {
    const key = this.objectKey(fileUrl);
    if (!key) {
      return;
    }
    const env = this.config.values;
    await this.client(false).send(
      new DeleteObjectCommand({
        Bucket: env.s3Bucket,
        Key: key,
      }),
    );
  }

  private objectKey(fileUrl: string): string | null {
    const prefix = `${this.publicBase()}/`;
    if (!fileUrl.startsWith(prefix)) {
      return null;
    }
    const key = fileUrl.slice(prefix.length);
    return key || null;
  }
}
