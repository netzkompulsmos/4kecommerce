import path from 'path';
import fs from 'fs/promises';

export function getPrivateReceiptDir(): string {
  return (
    process.env.ECOMMERCE_RECEIPT_DIR ||
    path.join(process.cwd(), '..', 'ecommerce-private-receipts')
  );
}

export async function ensurePrivateReceiptDir(): Promise<string> {
  const dir = getPrivateReceiptDir();
  await fs.mkdir(dir, { recursive: true });
  return dir;
}
