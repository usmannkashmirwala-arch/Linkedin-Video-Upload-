import fs from 'fs';
import path from 'path';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

export interface StorageAdapter {
  upload(key: string, buffer: Buffer, contentType: string): Promise<string>;
  getUrl(key: string): string;
}

// Saves files to LOCAL_UPLOADS_DIR and serves via Express /uploads/*
class LocalAdapter implements StorageAdapter {
  private dir: string;

  constructor() {
    this.dir = path.resolve(
      process.env.LOCAL_UPLOADS_DIR || path.join(process.cwd(), 'uploads')
    );
    if (!fs.existsSync(this.dir)) fs.mkdirSync(this.dir, { recursive: true });
  }

  async upload(key: string, buffer: Buffer, _contentType: string): Promise<string> {
    const filePath = path.join(this.dir, key);
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, buffer);
    return this.getUrl(key);
  }

  getUrl(key: string): string {
    // Use PUBLIC_BASE_URL so stored URLs work in production
    const base =
      process.env.PUBLIC_BASE_URL ||
      `http://localhost:${process.env.PORT || 3001}`;
    return `${base}/uploads/${key}`;
  }
}

class R2Adapter implements StorageAdapter {
  private client: S3Client;
  private bucket: string;
  private publicUrl: string;

  constructor() {
    this.bucket = process.env.R2_BUCKET_NAME || 'bcb-outreach';
    this.publicUrl = process.env.R2_PUBLIC_URL || '';

    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
      },
    });
  }

  async upload(key: string, buffer: Buffer, contentType: string): Promise<string> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
      })
    );
    return this.getUrl(key);
  }

  getUrl(key: string): string {
    return `${this.publicUrl}/${key}`;
  }
}

let _adapter: StorageAdapter | null = null;

export function getStorage(): StorageAdapter {
  if (!_adapter) {
    const adapter = process.env.STORAGE_ADAPTER || 'local';
    _adapter = adapter === 'r2' ? new R2Adapter() : new LocalAdapter();
    console.log(`Storage adapter: ${adapter}`);
  }
  return _adapter;
}
