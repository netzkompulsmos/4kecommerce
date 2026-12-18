import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getAdminSession } from '@/lib/auth';
import { uploadAsset } from '@/lib/storage';

const ALLOWED_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
};

export async function POST(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: 'Admin authentication required' },
      { status: 401 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get('image') as File | null;
    if (!file) {
      return NextResponse.json(
        { ok: false, error: 'No image file provided' },
        { status: 400 }
      );
    }
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { ok: false, error: 'Image must be 5 MB or smaller' },
        { status: 400 }
      );
    }

    const ext = ALLOWED_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { ok: false, error: 'Only JPG, PNG, GIF, or WebP images allowed' },
        { status: 400 }
      );
    }

    const filename = `icon_${crypto.randomBytes(8).toString('hex')}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { url } = await uploadAsset({
      buffer,
      filename,
      mimeType: file.type,
      folder: 'products',
    });

    return NextResponse.json({ ok: true, url });
  } catch (error) {
    console.error('POST /api/admin/products/upload error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to upload product image' },
      { status: 500 }
    );
  }
}
