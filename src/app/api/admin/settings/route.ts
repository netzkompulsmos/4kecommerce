import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getAdminSession } from '@/lib/auth';
import { getStoreSettings } from '@/lib/settings';
import type { ResultSetHeader, RowDataPacket } from 'mysql2';

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: 'Admin authentication required' },
      { status: 401 }
    );
  }

  try {
    const settings = await getStoreSettings();
    const announcements = await query<RowDataPacket[]>(
      'SELECT * FROM store_announcements ORDER BY created_at DESC LIMIT 50'
    ).catch(() => []);

    return NextResponse.json({ ok: true, settings, announcements });
  } catch (error) {
    console.error('GET /api/admin/settings error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to load settings' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: 'Admin authentication required' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const action = String(body.action ?? 'save_settings');

    if (action === 'publish_announcement') {
      const title = String(body.title ?? '').trim();
      const message = String(body.message ?? '').trim();
      if (!title || !message) {
        return NextResponse.json(
          { ok: false, error: 'Title and message are required' },
          { status: 400 }
        );
      }
      await query<ResultSetHeader>(
        'INSERT INTO store_announcements (title, message, is_active) VALUES (?, ?, 1)',
        [title, message]
      );
      return NextResponse.json({ ok: true });
    }

    if (action === 'deactivate_announcement') {
      await query<ResultSetHeader>(
        'UPDATE store_announcements SET is_active = 0 WHERE id = ?',
        [Number(body.id)]
      );
      return NextResponse.json({ ok: true });
    }

    const allowedKeys = [
      'store_name',
      'store_logo_url',
      'store_contact_url',
      'currency_symbol',
      'home_hero_title',
      'home_hero_description',
      'home_banner_url',
      'about_title',
      'about_description',
      'about_mission',
      'about_vision',
    ];

    for (const key of allowedKeys) {
      if (body[key] !== undefined) {
        await query<ResultSetHeader>(
          `INSERT INTO system_settings (setting_name, setting_value)
           VALUES (?, ?)
           ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
          [key, String(body[key]).trim()]
        );
      }
    }

    await query<ResultSetHeader>(
      'INSERT INTO store_announcements (title, message, target_account_id, is_active) VALUES (?, ?, NULL, 1)',
      [
        `✨ បច្ចុប្បន្នភាពហាង ${body.store_name ? String(body.store_name).trim() : '4K STORE'}`,
        body.home_hero_title
          ? `${String(body.home_hero_title).trim()} — ចូលទស្សនាទំព័រដើមឥឡូវនេះ!`
          : 'ការកំណត់ និងរូបរាងហាងថ្មីត្រូវបានធ្វើបច្ចុប្បន្នភាព!',
      ]
    ).catch(() => {});

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('POST /api/admin/settings error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to save settings' },
      { status: 500 }
    );
  }
}
