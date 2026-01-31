import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, BookOpen, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import Header from "@/components/Layout/Header";
import Sidebar from "@/components/Layout/Sidebar";

interface EnrolledCourse {
  id: number;
  title: string;
  description: string | null;
  grade: string | null;
  thumbnail_url: string | null;
  enrolledAt: string;
  lessonCount: number;
}

/**
 * My Courses / My Batches page
 * Shows all enrolled courses with "Continue Learning" buttons
 */
const MyCourses = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [courses, setCourses] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/login", { state: { from: "/dashboard/my-courses" } });
      return;
    }
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    const fetchEnrolledCourses = async () => {
      if (!user) return;

      try {
        // Fetch enrollments with course details
        const { data: enrollments, error } = await supabase
          .from("enrollments")
          .select(`
            course_id,
            purchased_at,
            status,
            courses (
              id,
              title,
              description,
              grade,
              thumbnail_url
            )
          `)
          .eq("user_id", user.id)
          .eq("status", "active");

        if (error) throw error;

        // Map to EnrolledCourse format with lesson counts
        const coursesWithCounts = await Promise.all(
          (enrollments || [])
            .filter(e => e.courses)
            .map(async (e) => {
              const course = e.courses as any;
              
              // Count lessons for this course
              const { count } = await supabase
                .from("lessons")
                .select("id", { count: "exact", head: true })
                .eq("course_id", course.id);

              return {
                id: course.id,
                title: course.title,
                description: course.description,
                grade: course.grade,
                thumbnail_url: course.thumbnail_url,
                enrolledAt: e.purchased_at,
                lessonCount: count || 0,
              };
            })
        );

        setCourses(coursesWithCounts);
      } catch (err) {
        console.error("Error fetching courses:", err);
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      fetchEnrolledCourses();
    }
  }, [user]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <Header onMenuClick={() => setSidebarOpen(true)} />

      <main className="flex-1 p-4 md:p-6">
        <div className="max-w-6xl mx-auto">
          {/* Page Title */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-foreground">My Courses</h1>
            <p className="text-muted-foreground mt-1">Continue learning from where you left off</p>
          </div>

          {/* Courses Grid */}
          {courses.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => (
                <Card key={course.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  {/* Thumbnail */}
                  <div className="aspect-video relative bg-gradient-to-br from-primary/20 to-primary/5">
                    {course.thumbnail_url ? (
                      <img
                        src={course.thumbnail_url}
                        alt={course.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <BookOpen className="h-12 w-12 text-primary/40" />
                      </div>
                    )}
                    {course.grade && (
                      <Badge className="absolute top-2 right-2" variant="secondary">
                        {course.grade}
                      </Badge>
                    )}
                  </div>

                  <CardHeader className="pb-2">
                    <CardTitle className="text-lg line-clamp-2">{course.title}</CardTitle>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {course.description && (
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {course.description}
                      </p>
                    )}

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        {course.lessonCount} lessons
                      </span>

                      <Button
                        size="sm"
                        onClick={() => navigate(`/classes/${course.id}/chapters`)}
                        className="gap-2"
                      >
                        <Play className="h-4 w-4" />
                        Continue
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <BookOpen className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
                <h3 className="text-lg font-medium mb-2">No courses yet</h3>
                <p className="text-muted-foreground mb-4">
                  You haven't enrolled in any courses yet.
                </p>
                <Button onClick={() => navigate("/courses")}>
                  Browse Courses
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Quick Actions */}
          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              variant="outline"
              onClick={() => navigate("/all-classes")}
              className="gap-2"
            >
              <BookOpen className="h-4 w-4" />
              All Classes
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default MyCourses;
