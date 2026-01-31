export {
  useLessons,
  useLesson,
  useCreateLesson,
  useUpdateLesson,
  useDeleteLesson,
  useToggleLessonLock,
} from '@/hooks/api/useLessons';

export type { Lesson, LessonInsert, LessonUpdate } from '@/hooks/api/useLessons';

export type LessonWithCourse = {
  id: number;
  courseId: number | null;
  title: string;
  description: string | null;
  videoUrl: string;
  isLocked: boolean | null;
  createdAt: string | null;
  courses?: {
    title: string;
    grade: string | null;
  } | null;
};
