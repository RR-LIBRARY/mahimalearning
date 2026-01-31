import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api';
import { toast } from 'sonner';

export interface Course {
  id: number;
  title: string;
  description: string | null;
  grade: string | null;
  imageUrl: string | null;
  thumbnailUrl: string | null;
  price: number | null;
  createdAt: string | null;
}

export type CourseInsert = Omit<Course, 'id' | 'createdAt'>;
export type CourseUpdate = Partial<CourseInsert>;

const QUERY_KEY = ['courses'];

export function useCourses() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => apiGet<Course[]>('/api/courses'),
  });
}

export function useCourse(id: number | null) {
  return useQuery({
    queryKey: ['course', id],
    queryFn: () => apiGet<Course>(`/api/courses/${id}`),
    enabled: !!id,
  });
}

export function useCoursesByGrade(grade: string | null) {
  const { data: courses, ...rest } = useCourses();
  const filtered = grade ? courses?.filter((c) => c.grade === grade) : courses;
  return { data: filtered, ...rest };
}

export function useCreateCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CourseInsert) => apiPost<Course>('/api/courses', input),
    onSuccess: () => {
      toast.success('Course created successfully!');
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: (err) => {
      toast.error('Failed to create course: ' + (err as Error).message);
    },
  });
}

export function useUpdateCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...updates }: CourseUpdate & { id: number }) =>
      apiPatch<Course>(`/api/courses/${id}`, updates),
    onSuccess: () => {
      toast.success('Course updated successfully!');
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: (err) => {
      toast.error('Failed to update course: ' + (err as Error).message);
    },
  });
}

export function useDeleteCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => apiDelete(`/api/courses/${id}`),
    onSuccess: () => {
      toast.success('Course deleted successfully!');
      queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: (err) => {
      toast.error('Failed to delete course: ' + (err as Error).message);
    },
  });
}
