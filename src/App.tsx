import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import Dashboard from "./pages/Dashboard";
import TasksPage from "./pages/TasksPage";
import TaskRecordsPage from "./pages/TaskRecordsPage";
import TodosPage from "./pages/TodosPage";
import ExpensesPage from "./pages/ExpensesPage";
import DiaryPage from "./pages/DiaryPage";
import CalendarPage from "./pages/CalendarPage";
import ChallengesPage from "./pages/ChallengesPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import ProofWallPage from "./pages/ProofWallPage";
import SessionsPage from "./pages/SessionsPage";
import SeoPage from "./pages/SeoPage";
import { AdminRoute } from "./components/AdminRoute";
import AdminAuthPage from "./pages/admin/AdminAuthPage";
import AdminLayout from "./components/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminUserDetail from "./pages/admin/AdminUserDetail";
import AdminAlerts from "./pages/admin/AdminAlerts";
import ProfilePage from "./pages/ProfilePage";
import SettingsPage from "./pages/SettingsPage";
import NotFound from "./pages/NotFound";
import { AppLayout } from "./components/layout/AppLayout";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="light">
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/admin/auth" element={<AdminAuthPage />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="users/:id" element={<AdminUserDetail />} />
              <Route path="seo" element={<SeoPage />} />
              <Route path="alerts" element={<AdminAlerts />} />
            </Route>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/tasks" element={<TasksPage />} />
              <Route path="/tasks/records" element={<TaskRecordsPage />} />
              <Route path="/todos" element={<TodosPage />} />
              <Route path="/expenses" element={<ExpensesPage />} />
              <Route path="/challenges" element={<ChallengesPage />} />
              <Route path="/diary" element={<DiaryPage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/proof-wall" element={<ProofWallPage />} />
              <Route path="/sessions" element={<SessionsPage />} />
              <Route path="/seo" element={<AdminRoute><SeoPage /></AdminRoute>} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
