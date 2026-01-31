import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api';
import { toast } from 'sonner';

export interface Lesson {
  id: number;
  courseId: number | null;
  title: string;
  description: string | null;
  videoUrl: string;
  isLocked: boolean | null;
  createdAt: string | null;
}

export type LessonInsert = Omit<Lesson, 'id' | 'createdAt'>;
export type LessonUpdate = Partial<LessonInsert>;

const QUERY_KEY = ['lessons'];

export function useLessons(courseId?: number) {
  return useQuery({
    queryKey: [...QUERY_KEY, courseId],
    queryFn: () => apiGet<Lesson[]>(`/api/courses/${courseId}/lessons`),
    enabled: !!courseId,
  });
}

export function useLesson(id?: number | string) {
  return useQuery({
    queryKey: ['lesson', id],
    queryFn: () => apiGet<Lesson>(`/api/lessons/${id}`),
    enabled: !!id,
  });
}

export function useCreateLesson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: LessonInsert) => apiPost<Lesson>('/api/lessons', input),
    onSuccess: (_, variables) => {
      toast.success('Lesson created!');
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      if (variables.courseId) {
        queryClient.invalidateQueries({ queryKey: [...QUERY_KEY, variables.courseId] });
      }
    },
    onError: (err) => {
      toast.error('Failed to create lesson: ' + (err as Error).message);
    },
  });
}

export function useUpdateLesson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...updates }: LessonUpdate & { id: number }) =>
      apiPatch<Lesson>(`/api/lessons/${id}`, updates),
    onSuccess: () => {
      toast.success('Lesson updated!');
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: (err) => {
      toast.error('Failed to update lesson: ' + (err as Error).message);
    },
  });
}

export function useDeleteLesson() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => apiDelete(`/api/lessons/${id}`),
    onSuccess: () => {
      toast.success('Lesson deleted!');
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: (err) => {
      toast.error('Failed to delete lesson: ' + (err as Error).message);
    },
  });
}

export function useToggleLessonLock() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, isLocked }: { id: number; isLocked: boolean }) =>
      apiPatch<Lesson>(`/api/lessons/${id}`, { isLocked }),
    onSuccess: (data) => {
      toast.success(data.isLocked ? 'Lesson locked' : 'Lesson unlocked');
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: (err) => {
      toast.error('Failed to update lesson: ' + (err as Error).message);
    },
  });
}
