import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';

const SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET ||
    process.env.TELEGRAM_RELAY_SECRET ||
    '4kecommerce-local-dev-secret-change-in-prod'
);

export const CUSTOMER_COOKIE = '4k_customer_session';
export const ADMIN_COOKIE = '4k_admin_session';

export interface CustomerSession {
  id: number;
  accountId?: number | null;
  name: string;
  email: string;
  username?: string | null;
  profile_picture?: string | null;
  local_avatar?: string | null;
}

export interface AdminSession {
  id: number;
  username: string;
  role: string;
  permissions: string[];
}

export function adminHasPermission(
  admin: AdminSession | null,
  permission: string
): boolean {
  if (!admin) return false;
  if (admin.role === 'admin') return true;
  return Array.isArray(admin.permissions) && admin.permissions.includes(permission);
}

export function parsePermissions(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export async function verifyPassword(
  plain: string,
  hashed: string
): Promise<boolean> {
  if (!hashed) return false;
  const normalized = hashed.startsWith('$2y$')
    ? `$2a$${hashed.slice(4)}`
    : hashed;
  return bcrypt.compare(plain, normalized);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function signToken(
  payload: Record<string, unknown>,
  expiresIn = '30d'
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(SECRET_KEY);
}

export async function verifyToken<T>(token: string): Promise<T | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY);
    return payload as unknown as T;
  } catch {
    return null;
  }
}

export async function getCustomerSession(): Promise<CustomerSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(CUSTOMER_COOKIE)?.value;
  if (!token) return null;
  return verifyToken<CustomerSession>(token);
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  return verifyToken<AdminSession>(token);
}
