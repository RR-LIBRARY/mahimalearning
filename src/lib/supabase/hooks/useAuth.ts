import { useAuth } from '@/contexts/AuthContext';

export function useSupabaseAuth() {
  const auth = useAuth();
  
  return {
    user: auth.user ? { id: String(auth.user.id), email: auth.user.email } : null,
    session: auth.user ? { user: { id: String(auth.user.id) } } : null,
    profile: auth.user ? {
      id: String(auth.user.id),
      full_name: auth.user.fullName,
      email: auth.user.email,
      role: auth.user.role,
    } : null,
    role: auth.user?.role ?? null,
    isLoading: auth.isLoading,
    isAuthenticated: auth.isAuthenticated,
    isAdmin: auth.isAdmin,
    isTeacher: auth.isTeacher,
    isStudent: auth.isStudent,
    signIn: auth.login,
    signUp: auth.signup,
    signOut: auth.logout,
    resetPassword: async () => ({ error: new Error('Password reset not available') }),
    updateProfile: async () => ({ error: new Error('Use /api/profile endpoint') }),
    refetch: auth.refetchUserData,
  };
}
