import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export type StorageBucket = 'course-videos' | 'course-materials' | 'receipts' | 'content' | 'book-covers' | 'avatars';

export interface UploadResult {
  publicUrl: string;
  path: string;
}

export const useStorage = () => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const uploadFile = useCallback(async (
    bucket: StorageBucket,
    file: File,
    folder: string = ''
  ): Promise<UploadResult | null> => {
    try {
      setUploading(true);
      setProgress(0);

      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = folder ? `${folder}/${fileName}` : fileName;

      setProgress(30);

      const { error: uploadError, data } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      setProgress(80);

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      setProgress(100);
      toast.success('File uploaded successfully!');
      
      return { publicUrl, path: filePath };
    } catch (err: any) {
      console.error("Error uploading file:", err);
      toast.error(err.message || "Failed to upload file");
      return null;
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }, []);

  const uploadImage = useCallback(async (
    file: File,
    folder: string = 'images'
  ): Promise<UploadResult | null> => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return null;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5MB');
      return null;
    }

    return uploadFile('content', file, folder);
  }, [uploadFile]);

  const uploadPDF = useCallback(async (
    file: File,
    folder: string = 'pdfs'
  ): Promise<UploadResult | null> => {
    if (file.type !== 'application/pdf') {
      toast.error('Please select a PDF file');
      return null;
    }

    if (file.size > 50 * 1024 * 1024) {
      toast.error('PDF must be less than 50MB');
      return null;
    }

    return uploadFile('content', file, folder);
  }, [uploadFile]);

  const uploadVideo = useCallback(async (
    file: File,
    folder: string = 'videos'
  ): Promise<UploadResult | null> => {
    if (!file.type.startsWith('video/')) {
      toast.error('Please select a video file');
      return null;
    }

    if (file.size > 500 * 1024 * 1024) {
      toast.error('Video must be less than 500MB');
      return null;
    }

    return uploadFile('course-videos', file, folder);
  }, [uploadFile]);

  const deleteFile = useCallback(async (
    bucket: StorageBucket,
    path: string
  ): Promise<boolean> => {
    try {
      const { error } = await supabase.storage
        .from(bucket)
        .remove([path]);

      if (error) throw error;
      
      toast.success('File deleted successfully!');
      return true;
    } catch (err: any) {
      console.error("Error deleting file:", err);
      toast.error(err.message || "Failed to delete file");
      return false;
    }
  }, []);

  const getSignedUrl = useCallback(async (
    bucket: StorageBucket,
    path: string,
    expiresIn: number = 3600
  ): Promise<string | null> => {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUrl(path, expiresIn);

      if (error) throw error;
      return data.signedUrl;
    } catch (err: any) {
      console.error("Error getting signed URL:", err);
      return null;
    }
  }, []);

  const listFiles = useCallback(async (
    bucket: StorageBucket,
    folder: string = ''
  ) => {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .list(folder);

      if (error) throw error;
      return data || [];
    } catch (err: any) {
      console.error("Error listing files:", err);
      return [];
    }
  }, []);

  return {
    uploading,
    progress,
    uploadFile,
    uploadImage,
    uploadPDF,
    uploadVideo,
    deleteFile,
    getSignedUrl,
    listFiles,
  };
};
