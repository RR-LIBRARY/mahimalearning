import { apiGet } from '@/lib/api';

export type AppRole = 'admin' | 'teacher' | 'student';

export function createAuthenticatedClient() {
  return null;
}

export async function checkUserRole(allowedRoles: AppRole[]): Promise<boolean> {
  try {
    const user = await apiGet('/api/auth/user');
    if (!user?.role) return false;
    return allowedRoles.includes(user.role as AppRole);
  } catch {
    return false;
  }
}

export async function getUserRole(): Promise<AppRole | null> {
  try {
    const user = await apiGet('/api/auth/user');
    return user?.role ?? null;
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<string> {
  const user = await apiGet('/api/auth/user');
  if (!user) throw new Error('Authentication required');
  if (user.role !== 'admin') throw new Error('Admin access required');
  return String(user.id);
}

export async function requireAdminOrTeacher(): Promise<{ userId: string; role: AppRole }> {
  const user = await apiGet('/api/auth/user');
  if (!user) throw new Error('Authentication required');
  if (user.role !== 'admin' && user.role !== 'teacher') {
    throw new Error('Admin or Teacher access required');
  }
  return { userId: String(user.id), role: user.role as AppRole };
}

export async function getCurrentUserWithRole(): Promise<{ userId: string; role: AppRole | null } | null> {
  try {
    const user = await apiGet('/api/auth/user');
    if (!user) return null;
    return { userId: String(user.id), role: user.role ?? null };
  } catch {
    return null;
  }
}
