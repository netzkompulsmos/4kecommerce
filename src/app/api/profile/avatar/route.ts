import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { query } from '@/lib/db';
import { CUSTOMER_COOKIE, getCustomerSession, signToken } from '@/lib/auth';
import { uploadAsset } from '@/lib/storage';
import type { ResultSetHeader } from 'mysql2';

const ALLOWED_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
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
    const file = formData.get('avatar') as File | null;
    if (!file) {
      return NextResponse.json(
        { ok: false, error: 'No avatar file uploaded' },
        { status: 400 }
      );
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { ok: false, error: 'File size must be under 5 MB' },
        { status: 400 }
      );
    }

    const ext = ALLOWED_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { ok: false, error: 'Only JPG, PNG, GIF, or WebP images are allowed' },
        { status: 400 }
      );
    }

    const accountId = session.accountId || session.id;
    const filename = `avatar_${accountId}_${crypto.randomBytes(6).toString('hex')}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { url: publicUrl } = await uploadAsset({
      buffer,
      filename,
      mimeType: file.type,
      folder: 'avatars',
    });

    await query<ResultSetHeader>(
      'UPDATE account SET local_avatar = ? WHERE id = ?',
      [publicUrl, accountId]
    );

    const updated = { ...session, local_avatar: publicUrl };
    const token = await signToken(updated, '30d');
    const response = NextResponse.json({ ok: true, local_avatar: publicUrl });
    response.cookies.set(CUSTOMER_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch (error) {
    console.error('POST /api/profile/avatar error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to upload avatar' },
      { status: 500 }
    );
  }
}
