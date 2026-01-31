import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost } from '@/lib/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface Enrollment {
  id: number;
  userId: number;
  courseId: number;
  status: string | null;
  purchasedAt: string | null;
}

const QUERY_KEY = ['enrollments'];

export function useEnrollments() {
  const { user } = useAuth();

  return useQuery({
    queryKey: [...QUERY_KEY, user?.id],
    queryFn: () => apiGet<Enrollment[]>('/api/enrollments'),
    enabled: !!user,
  });
}

export function useEnrolledCourseIds() {
  const { data: enrollments } = useEnrollments();
  
  return (enrollments || [])
    .filter((e) => e.status === 'active')
    .map((e) => e.courseId);
}

export function useIsEnrolled(courseId: number) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['enrollment', 'check', courseId, user?.id],
    queryFn: async () => {
      const enrollment = await apiGet<Enrollment | null>(`/api/enrollments/${courseId}`);
      return enrollment?.status === 'active';
    },
    enabled: !!user && !!courseId,
  });
}

export function useEnrollInCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ courseId }: { courseId: number }) =>
      apiPost<Enrollment>('/api/enrollments', { courseId, status: 'active' }),
    onSuccess: () => {
      toast.success('Successfully enrolled in course!');
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: (err) => {
      toast.error((err as Error).message);
    },
  });
}
