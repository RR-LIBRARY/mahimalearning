import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api';
import type { UserProfile, AppRole, Course, Lesson, Student, Enrollment } from '@/types/supabase';

export class TimeoutError extends Error {
  constructor(message = "Request timed out") {
    super(message);
    this.name = "TimeoutError";
  }
}

export class SupabaseError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string = 'UNKNOWN', status: number = 500) {
    super(message);
    this.name = 'SupabaseError';
    this.code = code;
    this.status = status;
  }
}

const DEFAULT_TIMEOUT = 8000;
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;

export function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number = DEFAULT_TIMEOUT
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new TimeoutError(`Request timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    promise
      .then((result) => {
        clearTimeout(timeoutId);
        resolve(result);
      })
      .catch((error) => {
        clearTimeout(timeoutId);
        reject(error);
      });
  });
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function withRetry<T>(
  fn: () => Promise<T>,
  options: {
    maxRetries?: number;
    retryDelay?: number;
    timeoutMs?: number;
    onRetry?: (attempt: number, error: Error) => void;
  } = {}
): Promise<T> {
  const {
    maxRetries = MAX_RETRIES,
    retryDelay = RETRY_DELAY,
    timeoutMs = DEFAULT_TIMEOUT,
    onRetry,
  } = options;

  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await withTimeout(fn(), timeoutMs);
    } catch (error) {
      lastError = error as Error;
      
      if (attempt < maxRetries) {
        onRetry?.(attempt, lastError);
        await sleep(retryDelay * attempt);
      }
    }
  }

  throw lastError;
}

export async function safeQuery<T>(
  queryFn: () => Promise<T>,
  fallbackData: T,
  options: {
    timeoutMs?: number;
    maxRetries?: number;
  } = {}
): Promise<T> {
  try {
    const result = await withRetry(queryFn, { ...options });
    return result ?? fallbackData;
  } catch (error) {
    console.warn("Query failed, using fallback:", error);
    return fallbackData;
  }
}

export function isOnline(): boolean {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

export async function getCurrentSession() {
  const user = await apiGet('/api/auth/user');
  if (!user) throw new SupabaseError('Not authenticated', 'AUTH_ERROR', 401);
  return { user: { id: String(user.id), email: user.email } };
}

export async function getCurrentUser() {
  const user = await apiGet('/api/auth/user');
  if (!user) throw new SupabaseError('Not authenticated', 'AUTH_ERROR', 401);
  return { id: String(user.id), email: user.email };
}

export async function getProfile(uid: string): Promise<UserProfile | null> {
  try {
    const profiles = await apiGet(`/api/profiles?userId=${uid}`);
    return profiles?.[0] ?? null;
  } catch {
    return null;
  }
}

export async function getUserRole(uid: string): Promise<AppRole | null> {
  try {
    const user = await apiGet(`/api/users/${uid}`);
    return user?.role ?? null;
  } catch {
    return null;
  }
}

export async function hasRole(uid: string, role: AppRole): Promise<boolean> {
  try {
    const userRole = await getUserRole(uid);
    return userRole === role;
  } catch {
    return false;
  }
}

export async function requireAdmin(uid?: string): Promise<void> {
  const user = await apiGet('/api/auth/user');
  const userId = uid || (user?.id ? String(user.id) : null);
  
  if (!userId) {
    throw new SupabaseError('Authentication required', 'UNAUTHORIZED', 401);
  }

  if (user?.role !== 'admin') {
    throw new SupabaseError('Admin access required', 'FORBIDDEN', 403);
  }
}

export async function requireTeacherOrAdmin(uid?: string): Promise<void> {
  const user = await apiGet('/api/auth/user');
  const userId = uid || (user?.id ? String(user.id) : null);
  
  if (!userId) {
    throw new SupabaseError('Authentication required', 'UNAUTHORIZED', 401);
  }

  if (user?.role !== 'teacher' && user?.role !== 'admin') {
    throw new SupabaseError('Teacher or Admin access required', 'FORBIDDEN', 403);
  }
}

export async function requireAuth(): Promise<string> {
  const user = await apiGet('/api/auth/user');
  
  if (!user) {
    throw new SupabaseError('Authentication required', 'UNAUTHORIZED', 401);
  }

  return String(user.id);
}

export async function insertSecure(
  table: string,
  payload: Record<string, unknown> | Record<string, unknown>[]
): Promise<{ data: unknown[] | null; error: SupabaseError | null }> {
  try {
    const data = await apiPost(`/api/${table}`, payload);
    return { data: Array.isArray(data) ? data : [data], error: null };
  } catch (err) {
    const error = err as Error;
    if (error.message.includes('duplicate') || error.message.includes('unique')) {
      return { data: null, error: new SupabaseError('Duplicate entry', 'DUPLICATE', 409) };
    }
    if (error.message.includes('permission') || error.message.includes('forbidden')) {
      return { data: null, error: new SupabaseError('Permission denied', 'RLS_VIOLATION', 403) };
    }
    return { data: null, error: new SupabaseError(error.message, 'UNKNOWN', 500) };
  }
}

export async function updateSecure(
  table: string,
  payload: Record<string, unknown>,
  filter: { column: string; value: unknown }
): Promise<{ data: unknown[] | null; error: SupabaseError | null }> {
  try {
    const data = await apiPatch(`/api/${table}/${filter.value}`, payload);
    return { data: Array.isArray(data) ? data : [data], error: null };
  } catch (err) {
    const error = err as Error;
    if (error.message.includes('permission') || error.message.includes('forbidden')) {
      return { data: null, error: new SupabaseError('Permission denied', 'RLS_VIOLATION', 403) };
    }
    return { data: null, error: new SupabaseError(error.message, 'UNKNOWN', 500) };
  }
}

export async function deleteSecure(
  table: string,
  filter: { column: string; value: unknown }
): Promise<{ error: SupabaseError | null }> {
  try {
    await apiDelete(`/api/${table}/${filter.value}`);
    return { error: null };
  } catch (err) {
    const error = err as Error;
    if (error.message.includes('permission') || error.message.includes('forbidden')) {
      return { error: new SupabaseError('Permission denied', 'RLS_VIOLATION', 403) };
    }
    return { error: new SupabaseError(error.message, 'UNKNOWN', 500) };
  }
}

export async function getAllCourses(): Promise<Course[]> {
  try {
    return await apiGet('/api/courses');
  } catch (error) {
    throw new SupabaseError((error as Error).message, 'FETCH_ERROR', 500);
  }
}

export async function getCourseById(id: number): Promise<Course | null> {
  try {
    return await apiGet(`/api/courses/${id}`);
  } catch {
    return null;
  }
}

export async function getLessonsByCourse(courseId: number): Promise<Lesson[]> {
  try {
    return await apiGet(`/api/courses/${courseId}/lessons`);
  } catch (error) {
    throw new SupabaseError((error as Error).message, 'FETCH_ERROR', 500);
  }
}

export async function isEnrolled(userId: string, courseId: number): Promise<boolean> {
  try {
    const enrollments = await apiGet(`/api/enrollments?userId=${userId}&courseId=${courseId}`);
    return enrollments?.some((e: Enrollment) => e.status === 'active') ?? false;
  } catch {
    return false;
  }
}

export async function getUserEnrollments(userId: string) {
  try {
    return await apiGet(`/api/enrollments?userId=${userId}`);
  } catch (error) {
    throw new SupabaseError((error as Error).message, 'FETCH_ERROR', 500);
  }
}

export async function getStudentsByClass(grade: number, section: string): Promise<Student[]> {
  try {
    return await apiGet(`/api/students?grade=${grade}&section=${section}`);
  } catch (error) {
    throw new SupabaseError((error as Error).message, 'FETCH_ERROR', 500);
  }
}
