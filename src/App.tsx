import { Suspense, lazy, useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import ProtectedRoute from "@/components/ProtectedRoute";

// Lazy load pages for better performance
const Index = lazy(() => import("./pages/Index"));
const Login = lazy(() => import("./pages/Login"));
const Signup = lazy(() => import("./pages/Signup"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Courses = lazy(() => import("./pages/Courses"));
const Course = lazy(() => import("./pages/Course"));
const Books = lazy(() => import("./pages/Books"));
const MyCourses = lazy(() => import("./pages/MyCourses"));
const AllClasses = lazy(() => import("./pages/AllClasses"));
const ChapterView = lazy(() => import("./pages/ChapterView"));
const LessonView = lazy(() => import("./pages/LessonView"));
const LectureView = lazy(() => import("./pages/LectureView"));
const LectureListing = lazy(() => import("./pages/LectureListing"));
const BuyCourse = lazy(() => import("./pages/BuyCourse"));
const Profile = lazy(() => import("./pages/Profile"));
const Materials = lazy(() => import("./pages/Materials"));
const Messages = lazy(() => import("./pages/Messages"));
const Notices = lazy(() => import("./pages/Notices"));
const Timetable = lazy(() => import("./pages/Timetable"));
const Attendance = lazy(() => import("./pages/Attendance"));
const Syllabus = lazy(() => import("./pages/Syllabus"));
const Settings = lazy(() => import("./pages/Settings"));
const Reports = lazy(() => import("./pages/Reports"));
const Students = lazy(() => import("./pages/Students"));
const Admin = lazy(() => import("./pages/Admin"));
const AdminLogin = lazy(() => import("./pages/AdminLogin"));
const AdminRegister = lazy(() => import("./pages/AdminRegister"));
const AdminUpload = lazy(() => import("./pages/AdminUpload"));
const AdminCMS = lazy(() => import("./pages/AdminCMS"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Loading fallback
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
  </div>
);

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* ========== PUBLIC ROUTES ========== */}
                <Route path="/" element={<Index />} />
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/courses" element={<Courses />} />
                <Route path="/books" element={<Books />} />
                <Route path="/buy-course" element={<BuyCourse />} />
                
                {/* ========== PROTECTED STUDENT ROUTES ========== */}
                <Route path="/dashboard" element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                } />
                <Route path="/dashboard/my-courses" element={
                  <ProtectedRoute>
                    <MyCourses />
                  </ProtectedRoute>
                } />
                <Route path="/profile" element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                } />
                <Route path="/messages" element={
                  <ProtectedRoute>
                    <Messages />
                  </ProtectedRoute>
                } />
                <Route path="/notices" element={
                  <ProtectedRoute>
                    <Notices />
                  </ProtectedRoute>
                } />
                <Route path="/settings" element={
                  <ProtectedRoute>
                    <Settings />
                  </ProtectedRoute>
                } />
                
                {/* ========== COURSE & LESSON ROUTES ========== */}
                <Route path="/course/:id" element={
                  <ProtectedRoute>
                    <Course />
                  </ProtectedRoute>
                } />
                <Route path="/all-classes" element={
                  <ProtectedRoute>
                    <AllClasses />
                  </ProtectedRoute>
                } />
                <Route path="/classes/:courseId/chapters" element={
                  <ProtectedRoute>
                    <ChapterView />
                  </ProtectedRoute>
                } />
                <Route path="/classes/:courseId/chapters/:chapterId" element={
                  <ProtectedRoute>
                    <LectureListing />
                  </ProtectedRoute>
                } />
                <Route path="/classes/:courseId/lessons" element={
                  <ProtectedRoute>
                    <LessonView />
                  </ProtectedRoute>
                } />
                <Route path="/classes/:courseId/lessons/:lessonId" element={
                  <ProtectedRoute>
                    <LectureView />
                  </ProtectedRoute>
                } />
                <Route path="/lesson/:id" element={
                  <ProtectedRoute>
                    <LectureView />
                  </ProtectedRoute>
                } />
                <Route path="/materials" element={
                  <ProtectedRoute>
                    <Materials />
                  </ProtectedRoute>
                } />
                <Route path="/timetable" element={
                  <ProtectedRoute>
                    <Timetable />
                  </ProtectedRoute>
                } />
                <Route path="/attendance" element={
                  <ProtectedRoute>
                    <Attendance />
                  </ProtectedRoute>
                } />
                <Route path="/syllabus" element={
                  <ProtectedRoute>
                    <Syllabus />
                  </ProtectedRoute>
                } />
                
                {/* ========== ADMIN ROUTES ========== */}
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin/register" element={<AdminRegister />} />
                <Route path="/admin" element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <Admin />
                  </ProtectedRoute>
                } />
                <Route path="/admin/upload" element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminUpload />
                  </ProtectedRoute>
                } />
                <Route path="/admin/cms" element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminCMS />
                  </ProtectedRoute>
                } />
                <Route path="/admin/students" element={
                  <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                    <Students />
                  </ProtectedRoute>
                } />
                <Route path="/admin/reports" element={
                  <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                    <Reports />
                  </ProtectedRoute>
                } />
                
                {/* ========== 404 CATCH-ALL ========== */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
