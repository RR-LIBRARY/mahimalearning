export type AppRole = "admin" | "teacher" | "student";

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

export interface Enrollment {
  id: number;
  userId: number;
  courseId: number;
  status: string | null;
  purchasedAt: string | null;
}
export type EnrollmentInsert = Omit<Enrollment, 'id' | 'purchasedAt'>;
export type EnrollmentUpdate = Partial<EnrollmentInsert>;

export interface PaymentRequest {
  id: number;
  userId: number | null;
  courseId: number | null;
  amount: number | null;
  status: string | null;
  transactionId: string | null;
  senderName: string | null;
  userName: string | null;
  screenshotUrl: string | null;
  createdAt: string | null;
}
export type PaymentRequestInsert = Omit<PaymentRequest, 'id' | 'createdAt'>;
export type PaymentRequestUpdate = Partial<PaymentRequestInsert>;

export interface Profile {
  id: number;
  userId?: number;
  fullName?: string | null;
  full_name?: string | null;
  email: string | null;
  mobile?: string | null;
  role: string | null;
  createdAt?: string | null;
}
export type ProfileInsert = Omit<Profile, 'id' | 'createdAt'>;
export type ProfileUpdate = Partial<ProfileInsert>;

export interface UserRole {
  id: number;
  userId: number;
  role: AppRole;
  createdAt: string;
}
export type UserRoleInsert = Omit<UserRole, 'id' | 'createdAt'>;

export interface Student {
  id: number;
  name: string;
  rollNumber: string;
  grade: number;
  section: string;
  createdAt: string;
}
export type StudentInsert = Omit<Student, 'id' | 'createdAt'>;
export type StudentUpdate = Partial<StudentInsert>;

export interface Attendance {
  id: number;
  studentId: number;
  date: string;
  status: string;
  createdAt: string;
}
export type AttendanceInsert = Omit<Attendance, 'id' | 'createdAt'>;
export type AttendanceUpdate = Partial<AttendanceInsert>;

export interface Material {
  id: number;
  courseId: number | null;
  lessonId: number | null;
  title: string;
  description: string | null;
  fileUrl: string;
  fileType: string;
  fileSize: number | null;
  uploadedBy: number | null;
  createdAt: string;
}
export type MaterialInsert = Omit<Material, 'id' | 'createdAt'>;
export type MaterialUpdate = Partial<MaterialInsert>;

export interface Message {
  id: number;
  senderId: number;
  recipientId: number;
  subject: string;
  content: string;
  isRead: boolean | null;
  createdAt: string;
}
export type MessageInsert = Omit<Message, 'id' | 'createdAt'>;
export type MessageUpdate = Partial<MessageInsert>;

export interface Notice {
  id: number;
  title: string;
  content: string;
  authorId: number | null;
  isPinned: boolean | null;
  targetRole: AppRole | null;
  expiresAt: string | null;
  createdAt: string;
}
export type NoticeInsert = Omit<Notice, 'id' | 'createdAt'>;
export type NoticeUpdate = Partial<NoticeInsert>;

export interface Comment {
  id: number;
  lessonId: number | null;
  userName: string;
  message: string;
  createdAt: string | null;
}
export type CommentInsert = Omit<Comment, 'id' | 'createdAt'>;
export type CommentUpdate = Partial<CommentInsert>;

export interface Note {
  id: number;
  lessonId: number | null;
  title: string;
  pdfUrl: string;
  createdAt: string | null;
}
export type NoteInsert = Omit<Note, 'id' | 'createdAt'>;
export type NoteUpdate = Partial<NoteInsert>;

export interface Syllabus {
  id: number;
  courseId: number;
  title: string;
  description: string | null;
  weekNumber: number | null;
  topics: string[] | null;
  createdAt: string;
}
export type SyllabusInsert = Omit<Syllabus, 'id' | 'createdAt'>;
export type SyllabusUpdate = Partial<SyllabusInsert>;

export interface Timetable {
  id: number;
  courseId: number | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string | null;
  teacherId: number | null;
  createdAt: string;
}
export type TimetableInsert = Omit<Timetable, 'id' | 'createdAt'>;
export type TimetableUpdate = Partial<TimetableInsert>;

export interface Book {
  id: string;
  title: string;
  author: string;
  description: string;
  coverUrl: string;
  amazonUrl: string;
  genre: string | null;
  position: number | null;
  clickCount: number | null;
  createdAt: string;
  updatedAt: string;
}
export type BookInsert = Omit<Book, 'id' | 'createdAt' | 'updatedAt'>;
export type BookUpdate = Partial<BookInsert>;

export interface Lead {
  id: number;
  parentName: string;
  email: string;
  grade: string;
  createdAt: string | null;
}
export type LeadInsert = Omit<Lead, 'id' | 'createdAt'>;

export interface LandingContent {
  sectionKey: string;
  content: string | null;
}

export interface SiteStat {
  id: number;
  statKey: string;
  statValue: string;
}

export type ProfilePublic = Pick<Profile, 'id' | 'fullName' | 'role' | 'createdAt'>;

export interface EnrollmentWithCourse extends Enrollment {
  courses?: Course;
}

export interface PaymentWithDetails extends PaymentRequest {
  courses?: Course | null;
  profiles?: Pick<Profile, 'fullName' | 'email'> | null;
}

export interface LessonWithCourse extends Lesson {
  courses?: Pick<Course, 'title' | 'grade'> | null;
}

export interface MaterialWithCourse extends Material {
  courses?: Pick<Course, 'title' | 'grade'> | null;
}

export interface UserWithRole extends Profile {
  role: AppRole | null;
}
