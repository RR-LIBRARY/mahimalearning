export { 
  createAuthenticatedClient,
  checkUserRole,
  getUserRole,
  requireAdmin,
  requireAdminOrTeacher,
  getCurrentUserWithRole,
} from './admin';

export * from './types';
export * from './hooks';
