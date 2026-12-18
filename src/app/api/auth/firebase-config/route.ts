import { NextResponse } from 'next/server';

export async function GET() {
  const apiKey = process.env.FIREBASE_API_KEY || '';
  const authDomain = process.env.FIREBASE_AUTH_DOMAIN || '';
  const projectId = process.env.FIREBASE_PROJECT_ID || '';
  const appId = process.env.FIREBASE_APP_ID || '';

  const configured = Boolean(apiKey && authDomain && projectId && appId);

  return NextResponse.json({
    ok: true,
    configured,
    config: configured
      ? { apiKey, authDomain, projectId, appId }
      : null,
  });
}
