import os from 'os';
import path from 'path';
import fs from 'fs/promises';

export function getPrivateReceiptDir(): string {
  if (process.env.ECOMMERCE_RECEIPT_DIR) {
    return process.env.ECOMMERCE_RECEIPT_DIR;
  }
  if (process.env.VERCEL === '1') {
    return path.join(os.tmpdir(), 'ecommerce-private-receipts');
  }
  return path.join(process.cwd(), '..', 'ecommerce-private-receipts');
}

export async function ensurePrivateReceiptDir(): Promise<string> {
  const dir = getPrivateReceiptDir();
  await fs.mkdir(dir, { recursive: true });
  return dir;
}
