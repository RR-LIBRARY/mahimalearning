import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { ChevronLeft, Loader2, FileText, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { Breadcrumbs, ChapterCard } from "@/components/course";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Chapter {
  id: string;
  code: string;
  title: string;
  description: string | null;
  position: number;
  lessonCount: number;
  completedLessons: number;
}

interface Course {
  id: number;
  title: string;
  grade: string | null;
}

interface Material {
  id: string;
  title: string;
  description: string | null;
  file_url: string;
  file_type: string;
  file_size: number | null;
}

const ChapterView = () => {
  const navigate = useNavigate();
  const { courseId } = useParams();
  const [course, setCourse] = useState<Course | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"chapters" | "material">("chapters");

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

        // Fetch chapters with lesson counts
        const { data: chaptersData, error: chaptersError } = await supabase
          .from("chapters")
          .select(`
            id,
            code,
            title,
            description,
            position,
            lessons(id)
          `)
          .eq("course_id", Number(courseId))
          .order("position", { ascending: true });

        if (chaptersError) throw chaptersError;

        // If no chapters exist, create virtual chapters from lessons
        if (!chaptersData || chaptersData.length === 0) {
          const { data: lessonsData } = await supabase
            .from("lessons")
            .select("*")
            .eq("course_id", Number(courseId))
            .order("created_at", { ascending: true });

          const virtualChapters: Chapter[] = (lessonsData || []).map((l: any, index: number) => ({
            id: l.id,
            code: `CH-${String(index + 1).padStart(2, "0")}`,
            title: l.title,
            description: l.description,
            position: index,
            lessonCount: 1,
            completedLessons: 0,
          }));

          setChapters(virtualChapters);
        } else {
          const formattedChapters: Chapter[] = chaptersData.map((c: any) => ({
            id: c.id,
            code: c.code,
            title: c.title,
            description: c.description,
            position: c.position,
            lessonCount: c.lessons?.length || 0,
            completedLessons: 0,
          }));

          setChapters(formattedChapters);
        }

        // Fetch materials for this course
        const { data: materialsData, error: materialsError } = await supabase
          .from("materials")
          .select("id, title, description, file_url, file_type, file_size")
          .eq("course_id", Number(courseId))
          .order("created_at", { ascending: false });

        if (!materialsError && materialsData) {
          setMaterials(materialsData);
        }
      } catch (err) {
        console.error("Error fetching data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [courseId]);

  // Format file size
  const formatSize = (bytes: number | null) => {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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
    { label: course.title },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="px-4 pt-6 pb-3 sticky top-0 z-20 bg-background">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/all-classes")}
            className="text-primary hover:opacity-80 transition-opacity"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <h1 className="text-xl font-semibold text-foreground">{course.title}</h1>
        </div>
      </header>

      {/* Breadcrumbs */}
      <Breadcrumbs segments={breadcrumbSegments} className="sticky top-[60px] z-10" />

      {/* Tab Bar */}
      <div className="flex gap-6 px-5 border-b border-border">
        <button
          onClick={() => setActiveTab("chapters")}
          className={cn(
            "pb-3 text-base font-medium relative transition-colors",
            activeTab === "chapters" ? "text-primary" : "text-muted-foreground"
          )}
        >
          Chapters
          {activeTab === "chapters" && (
            <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-primary rounded-full" />
          )}
        </button>
        <button
          onClick={() => setActiveTab("material")}
          className={cn(
            "pb-3 text-base font-medium relative transition-colors",
            activeTab === "material" ? "text-primary" : "text-muted-foreground"
          )}
        >
          Study Material
          {materials.length > 0 && (
            <Badge variant="secondary" className="ml-2 text-xs">
              {materials.length}
            </Badge>
          )}
          {activeTab === "material" && (
            <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-primary rounded-full" />
          )}
        </button>
      </div>

      {/* Content */}
      <div className="p-5 space-y-4">
        {activeTab === "chapters" &&
          chapters.map((chapter) => (
            <ChapterCard
              key={chapter.id}
              code={chapter.code}
              title={chapter.title}
              lectureCount={chapter.lessonCount}
              completedLectures={chapter.completedLessons}
              onClick={() => navigate(`/classes/${courseId}/chapters/${chapter.id}`)}
            />
          ))}

        {activeTab === "material" && materials.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {materials.map((material) => (
              <Card key={material.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="p-3 rounded-lg bg-muted">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium line-clamp-1">{material.title}</h4>
                      {material.description && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                          {material.description}
                        </p>
                      )}
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs">
                          {material.file_type.toUpperCase()}
                        </Badge>
                        {material.file_size && (
                          <span className="text-xs text-muted-foreground">
                            {formatSize(material.file_size)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-3"
                    asChild
                  >
                    <a href={material.file_url} target="_blank" rel="noopener noreferrer">
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </a>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {activeTab === "material" && materials.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No study material available yet.</p>
          </div>
        )}

        {activeTab === "chapters" && chapters.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p>No chapters available yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChapterView;
