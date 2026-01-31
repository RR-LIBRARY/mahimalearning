import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api';
import { toast } from 'sonner';

export interface Chapter {
  id: string;
  courseId: number;
  code: string;
  title: string;
  description: string | null;
  position: number;
  createdAt: string;
}

export interface ChapterWithCounts extends Chapter {
  lectureCount: number;
  completedLectures: number;
  dppCount: number;
  completedDpp: number;
}

export interface ChapterInsert {
  courseId: number;
  code: string;
  title: string;
  description?: string;
  position?: number;
}

export interface ChapterUpdate {
  id: string;
  code?: string;
  title?: string;
  description?: string;
  position?: number;
}

const QUERY_KEY = ['chapters'];

export function useChapters(courseId?: number) {
  return useQuery({
    queryKey: [...QUERY_KEY, courseId],
    queryFn: async (): Promise<ChapterWithCounts[]> => {
      if (!courseId) return [];
      const data = await apiGet<Chapter[]>(`/api/courses/${courseId}/chapters`);
      return data.map((ch) => ({
        ...ch,
        lectureCount: 0,
        completedLectures: 0,
        dppCount: 0,
        completedDpp: 0,
      }));
    },
    enabled: !!courseId,
  });
}

export function useChapter(id?: string) {
  return useQuery({
    queryKey: ['chapter', id],
    queryFn: () => apiGet<Chapter>(`/api/chapters/${id}`),
    enabled: !!id,
  });
}

export function useCreateChapter() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ChapterInsert) => apiPost<Chapter>('/api/chapters', input),
    onSuccess: (_, variables) => {
      toast.success('Chapter created!');
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...QUERY_KEY, variables.courseId] });
    },
    onError: (err) => {
      toast.error('Failed to create chapter: ' + (err as Error).message);
    },
  });
}

export function useUpdateChapter() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...updates }: ChapterUpdate) =>
      apiPatch<Chapter>(`/api/chapters/${id}`, updates),
    onSuccess: () => {
      toast.success('Chapter updated!');
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: (err) => {
      toast.error('Failed to update chapter: ' + (err as Error).message);
    },
  });
}

export function useDeleteChapter() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiDelete(`/api/chapters/${id}`),
    onSuccess: () => {
      toast.success('Chapter deleted!');
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: (err) => {
      toast.error('Failed to delete chapter: ' + (err as Error).message);
    },
  });
}
