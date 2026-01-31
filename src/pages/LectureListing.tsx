import { useState, useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ChevronLeft, Loader2, Play, FileText, Check, Download, Copy, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { Breadcrumbs, LectureModal } from "@/components/course";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import Header from "@/components/Layout/Header";
import Sidebar from "@/components/Layout/Sidebar";
import { format } from "date-fns";

interface Lesson {
  id: string;
  title: string;
  video_url: string;
  description: string | null;
  is_locked: boolean | null;
  lecture_type: string;
  position: number;
  youtube_id: string | null;
  duration: number | null;
  created_at: string | null;
}

interface Chapter {
  id: string;
  code: string;
  title: string;
  course_id: number;
}

interface Course {
  id: number;
  title: string;
  grade: string | null;
}

interface Note {
  id: string;
  title: string;
  pdf_url: string;
  lesson_id: string | null;
  created_at: string | null;
}

type TabType = "all" | "lectures" | "dpps" | "notes";

/**
 * Lecture Listing page within a chapter
 * PW-style with filters, thumbnails, and lecture cards
 */
const LectureListing = () => {
  const navigate = useNavigate();
  const { courseId, chapterId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, profile } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [course, setCourse] = useState<Course | null>(null);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [hasPurchased, setHasPurchased] = useState(false);

  // Modal state
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const isModalOpen = searchParams.get("lecture") !== null;

  // Check admin/teacher
  const isAdminOrTeacher = profile?.role === "admin" || profile?.role === "teacher";

  useEffect(() => {
    const fetchData = async () => {
      if (!courseId) return;

      try {
        // Fetch course
        const { data: courseData, error: courseError } = await supabase
          .from("courses")
          .select("id, title, grade")
          .eq("id", Number(courseId))
          .single();

        if (courseError) throw courseError;
        setCourse(courseData);

        // Check enrollment
        if (user) {
          const { data: enrollment } = await supabase
            .from("enrollments")
            .select("*")
            .eq("user_id", String(user.id))
            .eq("course_id", Number(courseId))
            .eq("status", "active")
            .maybeSingle();

          if (enrollment) setHasPurchased(true);
        }

        // If we have a chapter ID, fetch chapter info
        if (chapterId) {
          const { data: chapterData, error: chapterError } = await supabase
            .from("chapters")
            .select("id, code, title, course_id")
            .eq("id", chapterId)
            .single();

          if (!chapterError && chapterData) {
            setChapter(chapterData);

            // Fetch lessons for this chapter
            const { data: lessonsData, error: lessonsError } = await supabase
              .from("lessons")
              .select("*")
              .eq("chapter_id", chapterId)
              .order("position", { ascending: true });

            if (!lessonsError) {
              setLessons(
                (lessonsData || []).map((l: any, idx: number) => ({
                  ...l,
                  lecture_type: l.lecture_type || "VIDEO",
                  position: l.position || idx + 1,
                }))
              );
            }

            // Fetch notes for lessons in this chapter
            const lessonIds = (lessonsData || []).map((l: any) => l.id);
            if (lessonIds.length > 0) {
              const { data: notesData } = await supabase
                .from("notes")
                .select("*")
                .in("lesson_id", lessonIds)
                .order("created_at", { ascending: false });

              if (notesData) setNotes(notesData);
            }
          }
        } else {
          // No chapter ID - fetch all lessons for course directly
          const { data: lessonsData, error: lessonsError } = await supabase
            .from("lessons")
            .select("*")
            .eq("course_id", Number(courseId))
            .order("created_at", { ascending: true });

          if (!lessonsError) {
            setLessons(
              (lessonsData || []).map((l: any, idx: number) => ({
                ...l,
                lecture_type: l.lecture_type || "VIDEO",
                position: l.position || idx + 1,
              }))
            );

            // Fetch notes for all lessons in course
            const lessonIds = (lessonsData || []).map((l: any) => l.id);
            if (lessonIds.length > 0) {
              const { data: notesData } = await supabase
                .from("notes")
                .select("*")
                .in("lesson_id", lessonIds)
                .order("created_at", { ascending: false });

              if (notesData) setNotes(notesData);
            }
          }
        }
      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [courseId, chapterId, user]);

  // Handle lecture click
  const handleLectureClick = (lesson: Lesson) => {
    if (lesson.is_locked && !hasPurchased && !isAdminOrTeacher) {
      toast.error("This lecture is locked. Please purchase the course.");
      navigate(`/buy-course?id=${courseId}`);
      return;
    }

    setSelectedLesson(lesson);
    setSearchParams({ lecture: lesson.id });
  };

  // Handle modal close
  const handleModalClose = () => {
    setSelectedLesson(null);
    setSearchParams({});
  };

  // Filter lessons by tab
  const filteredLessons = lessons.filter((l) => {
    if (activeTab === "all") return true;
    if (activeTab === "lectures") return l.lecture_type === "VIDEO";
    if (activeTab === "dpps") return l.lecture_type === "DPP";
    if (activeTab === "notes") return l.lecture_type === "NOTES" || l.lecture_type === "PDF";
    return true;
  });

  // Format duration
  const formatDuration = (seconds: number | null) => {
    if (!seconds) return "";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Course not found</p>
      </div>
    );
  }

  const breadcrumbSegments = [
    { label: "All Classes", href: "/all-classes" },
    { label: course.title, href: `/classes/${courseId}/chapters` },
    ...(chapter ? [{ label: `${chapter.code} : ${chapter.title}` }] : []),
  ];

  const pageTitle = chapter ? `${chapter.code} : ${chapter.title}` : course.title;

  const tabs: { id: TabType; label: string }[] = [
    { id: "all", label: "All" },
    { id: "lectures", label: "Lectures" },
    { id: "dpps", label: "DPPs" },
    { id: "notes", label: "Notes" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <Header onMenuClick={() => setSidebarOpen(true)} />

      {/* Page Header */}
      <header className="px-4 pt-4 pb-3 bg-background sticky top-[60px] z-20">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(chapter ? `/classes/${courseId}/chapters` : "/all-classes")}
            className="text-primary hover:opacity-80 transition-opacity"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <h1 className="text-lg font-semibold text-foreground line-clamp-1">{pageTitle}</h1>
        </div>
      </header>

      {/* Breadcrumbs */}
      <Breadcrumbs segments={breadcrumbSegments} className="sticky top-[120px] z-10" />

      {/* Filter Pills */}
      <div className="flex gap-2 px-4 py-3 overflow-x-auto border-b border-border">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors",
              activeTab === tab.id
                ? "bg-foreground text-background"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Lecture List */}
      <div className="p-4 space-y-3 flex-1">
        {filteredLessons.map((lesson, idx) => {
          const isCompleted = false; // TODO: track completion
          const isLocked = lesson.is_locked && !hasPurchased && !isAdminOrTeacher;
          const createdDate = lesson.created_at 
            ? format(new Date(lesson.created_at), "d MMM")
            : "";

          return (
            <div
              key={lesson.id}
              className={cn(
                "bg-card border border-border rounded-xl overflow-hidden",
                lesson.lecture_type === "DPP" && "border-l-4 border-l-primary/50"
              )}
            >
              {/* Lecture type: VIDEO */}
              {(lesson.lecture_type === "VIDEO" || !lesson.lecture_type) && (
                <div className="flex gap-3 p-3">
                  {/* Thumbnail */}
                  <div className="relative min-w-[100px] h-[70px] rounded-lg bg-gradient-to-br from-slate-600 to-slate-800 flex items-center justify-center overflow-hidden">
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Play className="h-6 w-6 text-white/80" fill="white" />
                    </div>
                    {lesson.duration && (
                      <span className="absolute bottom-1 left-1 text-[10px] text-white bg-black/70 px-1 rounded">
                        {formatDuration(lesson.duration)}
                      </span>
                    )}
                    {isCompleted && (
                      <div className="absolute top-1 right-1 bg-green-500 rounded-full p-0.5">
                        <Check className="h-3 w-3 text-white" />
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                      <span className="uppercase font-medium">Lecture</span>
                      {createdDate && (
                        <>
                          <span>•</span>
                          <span>{createdDate}</span>
                        </>
                      )}
                      {isCompleted && (
                        <Check className="h-4 w-4 text-green-500 ml-auto" />
                      )}
                    </div>
                    <h4 className="font-medium text-foreground line-clamp-2 text-sm">
                      {lesson.title}
                    </h4>
                    <div className="flex items-center gap-2 mt-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs gap-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleLectureClick(lesson);
                        }}
                      >
                        <Play className="h-3 w-3" />
                        Watch Lecture
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Download className="h-4 w-4 text-muted-foreground" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Copy className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* DPP Card */}
              {lesson.lecture_type === "DPP" && (
                <div
                  className="flex items-center justify-between p-3 cursor-pointer hover:bg-muted/50"
                  onClick={() => handleLectureClick(lesson)}
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-primary" />
                    <span className="font-medium text-sm line-clamp-1">{lesson.title}</span>
                  </div>
                  <Button size="sm" variant="outline" className="text-xs gap-1">
                    Attempt DPP
                    <ChevronLeft className="h-3 w-3 rotate-180" />
                  </Button>
                </div>
              )}

              {/* Notes/PDF Card */}
              {(lesson.lecture_type === "NOTES" || lesson.lecture_type === "PDF") && (
                <div
                  className="flex items-center justify-between p-3 cursor-pointer hover:bg-muted/50"
                  onClick={() => handleLectureClick(lesson)}
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-purple-500" />
                    <span className="font-medium text-sm line-clamp-1">{lesson.title}</span>
                  </div>
                  <Badge variant="secondary" className="text-xs">PDF</Badge>
                </div>
              )}
            </div>
          );
        })}

        {filteredLessons.length === 0 && activeTab !== "notes" && (
          <div className="text-center py-12 text-muted-foreground">
            <p>No content available in this section.</p>
          </div>
        )}

        {/* Notes from notes table */}
        {activeTab === "notes" && notes.length > 0 && (
          <div className="space-y-3">
            {notes.map((note) => (
              <div
                key={note.id}
                className="bg-card border border-border rounded-xl p-3 flex items-center justify-between hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="p-2 rounded-lg bg-muted">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm line-clamp-1">{note.title}</h4>
                    {note.created_at && (
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(note.created_at), "d MMM yyyy")}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1"
                    asChild
                  >
                    <a href={note.pdf_url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-3 w-3" />
                      View
                    </a>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    asChild
                  >
                    <a href={note.pdf_url} download>
                      <Download className="h-4 w-4" />
                    </a>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "notes" && notes.length === 0 && filteredLessons.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No notes available yet.</p>
          </div>
        )}
      </div>

      {/* Lecture Modal */}
      <LectureModal
        isOpen={isModalOpen}
        onClose={handleModalClose}
        lesson={selectedLesson}
        userId={user?.id ? String(user.id) : undefined}
      />
    </div>
  );
};

export default LectureListing;
