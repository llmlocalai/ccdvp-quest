import { NextResponse } from 'next/server';
import { authConfigured, currentUser } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export async function GET() {
  const u = await currentUser();
  return NextResponse.json({ configured: authConfigured(), user: u ? { login: u.login, avatar: u.avatar, gid: u.gid } : null });
}
