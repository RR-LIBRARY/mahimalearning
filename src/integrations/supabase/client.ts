import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api';

type SupabaseResponse<T> = { data: T | null; error: Error | null };

function createStorageFromBucket(bucket: string) {
  return {
    async upload(path: string, file: File | Blob): Promise<SupabaseResponse<{ path: string }>> {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('path', path);
        formData.append('bucket', bucket);
        
        const response = await fetch('/api/storage/upload', {
          method: 'POST',
          credentials: 'include',
          body: formData,
        });
        
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({ error: 'Upload failed' }));
          return { data: null, error: new Error(errorData.error || 'Upload failed') };
        }
        
        const data = await response.json();
        return { data: { path: data.path }, error: null };
      } catch (error) {
        return { data: null, error: error as Error };
      }
    },
    getPublicUrl(path: string): { data: { publicUrl: string } } {
      return { data: { publicUrl: `/api/storage/${bucket}/${path}` } };
    },
    async remove(paths: string[]): Promise<SupabaseResponse<null>> {
      try {
        await apiPost('/api/storage/remove', { bucket, paths });
        return { data: null, error: null };
      } catch (error) {
        return { data: null, error: error as Error };
      }
    },
    async list(path: string = ''): Promise<SupabaseResponse<{ name: string }[]>> {
      try {
        const data = await apiGet(`/api/storage/${bucket}/list?path=${encodeURIComponent(path)}`);
        return { data, error: null };
      } catch (error) {
        return { data: null, error: error as Error };
      }
    },
  };
}

const storage = {
  from(bucket: string) {
    return createStorageFromBucket(bucket);
  },
};

type AuthUser = { id: string; email: string };
type AuthSession = { user: AuthUser };

const auth = {
  async getSession(): Promise<{ data: { session: AuthSession | null }; error: Error | null }> {
    try {
      const user = await apiGet('/api/auth/user');
      if (user) {
        return { 
          data: { 
            session: { 
              user: { id: String(user.id), email: user.email } 
            } 
          }, 
          error: null 
        };
      }
      return { data: { session: null }, error: null };
    } catch {
      return { data: { session: null }, error: null };
    }
  },
  
  async getUser(): Promise<{ data: { user: AuthUser | null }; error: Error | null }> {
    try {
      const user = await apiGet('/api/auth/user');
      if (user) {
        return { 
          data: { 
            user: { id: String(user.id), email: user.email } 
          }, 
          error: null 
        };
      }
      return { data: { user: null }, error: null };
    } catch {
      return { data: { user: null }, error: null };
    }
  },
  
  async signInWithPassword({ email, password }: { email: string; password: string }): Promise<{ data: { session: AuthSession | null }; error: Error | null }> {
    try {
      const user = await apiPost('/api/auth/login', { email, password });
      return { 
        data: { 
          session: { 
            user: { id: String(user.id), email: user.email } 
          } 
        }, 
        error: null 
      };
    } catch (error) {
      return { data: { session: null }, error: error as Error };
    }
  },
  
  async signUp({ email, password, options }: { email: string; password: string; options?: { data?: Record<string, unknown> } }): Promise<{ data: { user: AuthUser | null; session: AuthSession | null }; error: Error | null }> {
    try {
      const userData = options?.data || {};
      const user = await apiPost('/api/auth/register', { 
        email, 
        password,
        fullName: userData.full_name || '',
        phone: userData.phone || '',
      });
      return { 
        data: { 
          user: { id: String(user.id), email: user.email },
          session: { user: { id: String(user.id), email: user.email } }
        }, 
        error: null 
      };
    } catch (error) {
      return { data: { user: null, session: null }, error: error as Error };
    }
  },
  
  async signOut(): Promise<{ error: Error | null }> {
    try {
      await apiPost('/api/auth/logout');
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  },
  
  async updateUser({ password }: { password?: string }): Promise<{ data: { user: AuthUser | null }; error: Error | null }> {
    try {
      if (password) {
        await apiPatch('/api/auth/password', { password });
      }
      const user = await apiGet('/api/auth/user');
      return { 
        data: { 
          user: user ? { id: String(user.id), email: user.email } : null 
        }, 
        error: null 
      };
    } catch (error) {
      return { data: { user: null }, error: error as Error };
    }
  },
  
  async resetPasswordForEmail(email: string, _options?: { redirectTo?: string }): Promise<{ error: Error | null }> {
    try {
      await apiPost('/api/auth/reset-password', { email });
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  },
  
  onAuthStateChange(callback: (event: string, session: AuthSession | null) => void): { data: { subscription: { unsubscribe: () => void } } } {
    auth.getSession().then(({ data }) => {
      callback('INITIAL_SESSION', data.session);
    });
    
    return { 
      data: { 
        subscription: { 
          unsubscribe: () => {} 
        } 
      } 
    };
  },
};

type QueryBuilder<T> = {
  select: (columns?: string) => QueryBuilder<T>;
  insert: (data: Partial<T> | Partial<T>[]) => QueryBuilder<T>;
  update: (data: Partial<T>) => QueryBuilder<T>;
  delete: () => QueryBuilder<T>;
  eq: (column: string, value: unknown) => QueryBuilder<T>;
  neq: (column: string, value: unknown) => QueryBuilder<T>;
  in: (column: string, values: unknown[]) => QueryBuilder<T>;
  single: () => Promise<SupabaseResponse<T>>;
  order: (column: string, options?: { ascending?: boolean }) => QueryBuilder<T>;
  limit: (count: number) => QueryBuilder<T>;
  then: <TResult>(resolve: (value: SupabaseResponse<T[]>) => TResult) => Promise<TResult>;
};

function createQueryBuilder<T>(table: string): QueryBuilder<T> {
  let operation = 'select';
  let selectColumns = '*';
  let insertData: unknown = null;
  let updateData: unknown = null;
  const filters: { column: string; op: string; value: unknown }[] = [];
  let orderColumn = '';
  let orderAscending = true;
  let limitCount = 0;
  let isSingle = false;

  const execute = async (): Promise<SupabaseResponse<T[]>> => {
    try {
      const params = new URLSearchParams();
      if (selectColumns !== '*') params.set('select', selectColumns);
      filters.forEach((f, i) => params.set(`filter${i}`, `${f.column}:${f.op}:${f.value}`));
      if (orderColumn) params.set('order', `${orderColumn}:${orderAscending ? 'asc' : 'desc'}`);
      if (limitCount) params.set('limit', String(limitCount));

      let data: T[];
      
      switch (operation) {
        case 'select':
          data = await apiGet(`/api/${table}?${params}`);
          break;
        case 'insert':
          data = await apiPost(`/api/${table}`, insertData);
          break;
        case 'update':
          const updateFilters = filters.map(f => `${f.column}=${f.value}`).join('&');
          data = await apiPatch(`/api/${table}?${updateFilters}`, updateData);
          break;
        case 'delete':
          const deleteFilters = filters.map(f => `${f.column}=${f.value}`).join('&');
          await apiDelete(`/api/${table}?${deleteFilters}`);
          data = [];
          break;
        default:
          data = [];
      }
      
      return { data: Array.isArray(data) ? data : [data], error: null };
    } catch (error) {
      return { data: null, error: error as Error };
    }
  };

  const builder: QueryBuilder<T> = {
    select(columns = '*') {
      operation = 'select';
      selectColumns = columns;
      return builder;
    },
    insert(data) {
      operation = 'insert';
      insertData = data;
      return builder;
    },
    update(data) {
      operation = 'update';
      updateData = data;
      return builder;
    },
    delete() {
      operation = 'delete';
      return builder;
    },
    eq(column, value) {
      filters.push({ column, op: 'eq', value });
      return builder;
    },
    neq(column, value) {
      filters.push({ column, op: 'neq', value });
      return builder;
    },
    in(column, values) {
      filters.push({ column, op: 'in', value: values.join(',') });
      return builder;
    },
    single() {
      isSingle = true;
      return execute().then(result => {
        if (result.error) return { data: null, error: result.error };
        if (!result.data || result.data.length === 0) {
          return { data: null, error: new Error('PGRST116') };
        }
        return { data: result.data[0], error: null };
      }) as Promise<SupabaseResponse<T>>;
    },
    order(column, options = {}) {
      orderColumn = column;
      orderAscending = options.ascending !== false;
      return builder;
    },
    limit(count) {
      limitCount = count;
      return builder;
    },
    then(resolve) {
      return execute().then(resolve);
    },
  };

  return builder;
}

function from<T = unknown>(table: string): QueryBuilder<T> {
  return createQueryBuilder<T>(table);
}

async function rpc(functionName: string, params?: Record<string, unknown>): Promise<SupabaseResponse<unknown>> {
  try {
    const data = await apiPost(`/api/rpc/${functionName}`, params || {});
    return { data, error: null };
  } catch (error) {
    return { data: null, error: error as Error };
  }
}

export const supabase = {
  auth,
  storage,
  from,
  rpc,
};

export type { SupabaseResponse };
