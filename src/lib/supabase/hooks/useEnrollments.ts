export {
  useEnrollments,
  useEnrolledCourseIds,
  useIsEnrolled,
  useEnrollInCourse,
} from '@/hooks/api/useEnrollments';

export type { Enrollment } from '@/hooks/api/useEnrollments';

export function useAllEnrollments() {
  return useEnrollments();
}

export type EnrollmentWithCourse = {
  id: number;
  userId: number;
  courseId: number;
  status: string | null;
  purchasedAt: string | null;
  courses?: any;
};

import { useEnrollments } from '@/hooks/api/useEnrollments';
