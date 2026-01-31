import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface Material {
  id: string;
  courseId: number | null;
  lessonId: string | null;
  title: string;
  description: string | null;
  fileUrl: string;
  fileType: string;
  fileSize: number | null;
  uploadedBy: string | null;
  createdAt: string;
}

export interface MaterialWithCourse extends Material {
  course?: {
    title: string;
    grade: string | null;
  };
}

export interface MaterialInput {
  courseId?: number;
  lessonId?: string;
  title: string;
  description?: string;
  fileUrl?: string;
  fileType?: string;
  fileSize?: number;
  file?: File;
}

/**
 * Hook to manage materials with direct Supabase integration
 * Provides CRUD operations for study materials
 */
export const useMaterials = (courseId?: number, lessonId?: string) => {
  const { user, isAdmin, isTeacher } = useAuth();
  const [materials, setMaterials] = useState<MaterialWithCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMaterials = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let query = supabase
        .from('materials')
        .select(`
          *,
          courses:course_id (title, grade)
        `)
        .order('created_at', { ascending: false });

      if (courseId) {
        query = query.eq('course_id', courseId);
      }

      if (lessonId) {
        query = query.eq('lesson_id', lessonId);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) throw fetchError;

      const formattedMaterials: MaterialWithCourse[] = (data || []).map((m: any) => ({
        id: m.id,
        courseId: m.course_id,
        lessonId: m.lesson_id,
        title: m.title,
        description: m.description,
        fileUrl: m.file_url,
        fileType: m.file_type,
        fileSize: m.file_size,
        uploadedBy: m.uploaded_by,
        createdAt: m.created_at,
        course: m.courses ? {
          title: m.courses.title,
          grade: m.courses.grade
        } : undefined
      }));

      setMaterials(formattedMaterials);
    } catch (err: any) {
      console.error("Error fetching materials:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [courseId, lessonId]);

  const uploadMaterial = useCallback(async (input: MaterialInput): Promise<boolean> => {
    if (!user || (!isAdmin && !isTeacher)) {
      toast.error("You don't have permission to upload materials");
      return false;
    }

    try {
      setUploading(true);

      let fileUrl = input.fileUrl || "";
      let fileType = input.fileType || "";
      let fileSize = input.fileSize || 0;

      // If file is provided, upload to Supabase Storage
      if (input.file) {
        const file = input.file;
        const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
        const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `materials/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('course-materials')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        // Get public URL
        const { data: urlData } = supabase.storage
          .from('course-materials')
          .getPublicUrl(filePath);

        fileUrl = urlData.publicUrl;
        fileType = fileExt;
        fileSize = file.size;
      }

      // Insert material record
      const { error: insertError } = await supabase
        .from('materials')
        .insert({
          course_id: input.courseId || null,
          lesson_id: input.lessonId || null,
          title: input.title,
          description: input.description || null,
          file_url: fileUrl,
          file_type: fileType,
          file_size: fileSize,
          uploaded_by: user.id,
        });

      if (insertError) throw insertError;

      toast.success("Material uploaded successfully!");
      await fetchMaterials();
      return true;
    } catch (err: any) {
      console.error("Error uploading material:", err);
      toast.error(err.message || "Failed to upload material");
      return false;
    } finally {
      setUploading(false);
    }
  }, [user, isAdmin, isTeacher, fetchMaterials]);

  const deleteMaterial = useCallback(async (id: string): Promise<boolean> => {
    if (!user || (!isAdmin && !isTeacher)) {
      toast.error("You don't have permission to delete materials");
      return false;
    }

    try {
      const { error: deleteError } = await supabase
        .from('materials')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;

      toast.success("Material deleted!");
      await fetchMaterials();
      return true;
    } catch (err: any) {
      console.error("Error deleting material:", err);
      toast.error(err.message || "Failed to delete material");
      return false;
    }
  }, [user, isAdmin, isTeacher, fetchMaterials]);

  useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials]);

  return {
    materials,
    loading,
    uploading,
    error,
    fetchMaterials,
    uploadMaterial,
    deleteMaterial,
  };
};
