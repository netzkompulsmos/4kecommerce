import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { query } from '@/lib/db';
import { getCustomerSession } from '@/lib/auth';
import { uploadAsset } from '@/lib/storage';
import type { ResultSetHeader } from 'mysql2';

const ALLOWED_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function POST(request: NextRequest) {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required' },
      { status: 401 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get('cover') as File | null;
    if (!file) {
      return NextResponse.json(
        { ok: false, error: 'No cover file uploaded' },
        { status: 400 }
      );
    }
    if (file.size > 8 * 1024 * 1024) {
      return NextResponse.json(
        { ok: false, error: 'File size must be under 8 MB' },
        { status: 400 }
      );
    }

    const ext = ALLOWED_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { ok: false, error: 'Only JPG, PNG, or WebP images are allowed' },
        { status: 400 }
      );
    }

    const accountId = session.accountId || session.id;
    const filename = `cover_${accountId}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { url: publicUrl } = await uploadAsset({
      buffer,
      filename,
      mimeType: file.type,
      folder: 'covers',
    });

    await query<ResultSetHeader>(
      'UPDATE account SET cover_photo = ? WHERE id = ?',
      [publicUrl, accountId]
    );

    return NextResponse.json({ ok: true, cover_photo: publicUrl });
  } catch (error) {
    console.error('POST /api/profile/cover error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to upload cover' },
      { status: 500 }
    );
  }
}
