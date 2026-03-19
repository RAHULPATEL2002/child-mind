import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider, useAuth } from './contexts/AuthContext';
import PrivateRoute from './components/PrivateRoute';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Pages
import LoginPage from './pages/LoginPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import VerifyOtpPage from './pages/VerifyOtpPage';
import RegisterPage from './pages/RegisterPage';
import EmotionTrackingPage from './pages/EmotionTrackingPage';
import EmotionLog from './pages/EmotionLog';
import AssessmentsPage from './pages/AssessmentsPage';
import DashboardRouter from './dashboards/DashboardRouter';
import ProfessionalsPage from './pages/ProfessionalsPage';
import ArticlesPage from './pages/ArticlesPage';
import ArticleDetailPage from './pages/ArticleDetailPage';
import ArticleCreatePage from './pages/ArticleCreatePage';
import SavedArticlesPage from './pages/SavedArticlesPage';
import ProfessionalVerificationForm from './pages/ProfessionalVerificationForm';
import ForumPage from './pages/ForumPage';
import ProfilePage from './pages/ProfilePage';

// Dashboards / child/parent/therapist
import ChildDashboard from './dashboards/ChildDashboard';
import ParentDashboard from './dashboards/ParentDashboard';
import TherapistDashboard from './dashboards/TherapistDashboard';

// Child pages
import GamesDashboard from './games/GamesDashboard';
import BadgeWall from './rewards/BadgeWall';

// Games (individual)
import EmotionMatchGame from './games/emotional/EmotionMatchGame';
import BreathingGame from './games/emotional/BreathingGame';
import MemoryMatchGame from './games/cognitive/MemoryMatchGame';
import AttentionBooster from './games/cognitive/AttentionBooster';
import EmotionDetective from './games/social/EmotionDetective';
import RolePlayStories from './games/social/RolePlayStories';
import ConflictResolver from './games/social/ConflictResolver';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/dashboard" />} />
      <Route path="/verify-email/:token" element={<VerifyEmailPage />} />
      <Route path="/register" element={!user ? <RegisterPage /> : <Navigate to="/dashboard" />} />
      <Route path="/verify-otp" element={!user ? <VerifyOtpPage /> : <Navigate to="/dashboard" />} />

      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <DashboardRouter />
          </PrivateRoute>
        }
      />

      {/* Top-level dashboards for specific roles */}
      <Route
        path="/child"
        element={
          <PrivateRoute>
            <ChildDashboard />
          </PrivateRoute>
        }
      />

      <Route
        path="/parent"
        element={
          <PrivateRoute>
            <ParentDashboard />
          </PrivateRoute>
        }
      />

      <Route
        path="/therapist"
        element={
          <PrivateRoute>
            <TherapistDashboard />
          </PrivateRoute>
        }
      />

      {/* Child routes */}
      <Route
        path="/child/mood"
        element={
          <PrivateRoute>
            <EmotionTrackingPage />
          </PrivateRoute>
        }
      />

      <Route
        path="/child/games"
        element={
          <PrivateRoute>
            <GamesDashboard />
          </PrivateRoute>
        }
      />

      <Route
        path="/child/rewards"
        element={
          <PrivateRoute>
            <BadgeWall />
          </PrivateRoute>
        }
      />

      <Route
        path="/child/profile"
        element={
          <PrivateRoute>
            <ProfilePage />
          </PrivateRoute>
        }
      />

      <Route
        path="/emotion-log"
        element={
          <PrivateRoute>
            <EmotionLog />
          </PrivateRoute>
        }
      />

      {/* Games routes */}
      <Route
        path="/games/emotion"
        element={
          <PrivateRoute>
            <EmotionMatchGame />
          </PrivateRoute>
        }
      />

      <Route
        path="/games/breathing"
        element={
          <PrivateRoute>
            <BreathingGame />
          </PrivateRoute>
        }
      />

      <Route
        path="/games/memory"
        element={
          <PrivateRoute>
            <MemoryMatchGame />
          </PrivateRoute>
        }
      />

      <Route
        path="/games/attention"
        element={
          <PrivateRoute>
            <AttentionBooster />
          </PrivateRoute>
        }
      />

      <Route
        path="/games/social/emotion-detective"
        element={
          <PrivateRoute>
            <EmotionDetective />
          </PrivateRoute>
        }
      />

      <Route
        path="/games/social/role-play"
        element={
          <PrivateRoute>
            <RolePlayStories />
          </PrivateRoute>
        }
      />

      <Route
        path="/games/social/conflict"
        element={
          <PrivateRoute>
            <ConflictResolver />
          </PrivateRoute>
        }
      />

      <Route
        path="/emotions"
        element={
          <PrivateRoute>
            <EmotionTrackingPage />
          </PrivateRoute>
        }
      />

      <Route
        path="/assessments"
        element={
          <PrivateRoute>
            <AssessmentsPage />
          </PrivateRoute>
        }
      />

      <Route
        path="/professionals"
        element={
          <PrivateRoute>
            <ProfessionalsPage />
          </PrivateRoute>
        }
      />

      <Route
        path="/articles"
        element={
          <PrivateRoute>
            <ArticlesPage />
          </PrivateRoute>
        }
      />

      <Route
        path="/articles/create"
        element={
          <PrivateRoute>
            <ArticleCreatePage />
          </PrivateRoute>
        }
      />

      <Route
        path="/articles/saved"
        element={
          <PrivateRoute>
            <SavedArticlesPage />
          </PrivateRoute>
        }
      />

      <Route
        path="/articles/:slug"
        element={
          <PrivateRoute>
            <ArticleDetailPage />
          </PrivateRoute>
        }
      />

      <Route
        path="/verification"
        element={
          <PrivateRoute>
            <ProfessionalVerificationForm />
          </PrivateRoute>
        }
      />

      <Route
        path="/forum"
        element={
          <PrivateRoute>
            <ForumPage />
          </PrivateRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <PrivateRoute>
            <ProfilePage />
          </PrivateRoute>
        }
      />

      {/* Root goes to Login as requested */}
      <Route path="/" element={<LoginPage />} />
    </Routes>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Router>
          <div className="App">
            <Navbar />
            <main style={{ minHeight: 'calc(100vh - 200px)' }}>
              <AppRoutes />
            </main>
            <Footer />
            <ToastContainer
              position="top-right"
              autoClose={3000}
              hideProgressBar={false}
              newestOnTop={false}
              closeOnClick
              rtl={false}
              pauseOnFocusLoss
              draggable
              pauseOnHover
            />
          </div>
        </Router>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;




