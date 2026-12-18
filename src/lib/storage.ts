import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { ensurePrivateReceiptDir } from '@/lib/receipts';

function getCloudinaryConfig() {
  const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();
  if (cloudName && apiKey && apiSecret) {
    return { cloudName, apiKey, apiSecret };
  }
  return null;
}

export async function uploadAsset(options: {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  folder: 'avatars' | 'covers' | 'products' | 'receipts';
}): Promise<{ url: string; storedAs: string }> {
  const cfg = getCloudinaryConfig();

  if (cfg) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const cloudFolder = `4kecommerce/${options.folder}`;
    const sigBase = `folder=${cloudFolder}&timestamp=${timestamp}${cfg.apiSecret}`;
    const signature = crypto.createHash('sha1').update(sigBase).digest('hex');

    const form = new FormData();
    form.append(
      'file',
      new Blob([new Uint8Array(options.buffer)], { type: options.mimeType }),
      options.filename
    );
    form.append('api_key', cfg.apiKey);
    form.append('timestamp', timestamp);
    form.append('folder', cloudFolder);
    form.append('signature', signature);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cfg.cloudName}/auto/upload`,
      {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(20000),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Cloudinary upload failed: ${errText}`);
    }

    const data = await res.json();
    return {
      url: String(data.secure_url),
      storedAs: String(data.secure_url),
    };
  }

  // Local disk fallback when Cloudinary is not configured
  if (options.folder === 'receipts') {
    const receiptDir = await ensurePrivateReceiptDir();
    await fs.writeFile(
      path.join(/*turbopackIgnore: true*/ receiptDir, options.filename),
      options.buffer
    );
    return { url: options.filename, storedAs: options.filename };
  }

  const dir = path.join(/*turbopackIgnore: true*/ process.cwd(), 'public', 'img', options.folder);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(/*turbopackIgnore: true*/ dir, options.filename), options.buffer);
  const publicUrl = `/img/${options.folder}/${options.filename}`;
  return { url: publicUrl, storedAs: publicUrl };
}
