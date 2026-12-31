import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { UserDashboard } from './pages/UserDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { RankingPage } from './pages/RankingPage';
import { CommunityVotingPage } from './pages/CommunityVotingPage';
import { ResourceCatalogPage } from './pages/ResourceCatalogPage';
import { AllocationHistoryPage } from './pages/AllocationHistoryPage';

import { Navbar } from './components/Navbar';
import { RequestModal } from './components/RequestModal';

function ProtectedRoute({ children, requireAdmin = false }) {
  const { loading, isAuthenticated, isAdmin } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F5] text-[#4A534E]">
        <p className="text-xs font-semibold uppercase tracking-wider">Loading Crowd Resource Allocator...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function MainLayout({ children }) {
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1E2421] flex flex-col">
      <Navbar onOpenRequestModal={() => setIsRequestModalOpen(true)} />
      <main className="flex-1 pb-12">
        {children}
      </main>

      <footer className="border-t border-[#E2DDD4] py-5 text-xs text-[#6D7671] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Crowd Resource Allocator — Transparent Community Prioritization</span>
          <span className="font-mono text-[11px]">Weights: Urgency 50% | Community Votes 30% | Availability 20%</span>
        </div>
      </footer>

      <RequestModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        onSubmitted={() => {
          window.dispatchEvent(new Event('cra:data-updated'));
        }}
      />
    </div>
  );
}

function RootRedirect() {
  const { loading, isAuthenticated, isAdmin } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={isAdmin ? '/admin' : '/dashboard'} replace />;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <UserDashboard />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute requireAdmin>
                <MainLayout>
                  <AdminDashboard />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/ranking"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <RankingPage />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/voting"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <CommunityVotingPage />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/resources"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <ResourceCatalogPage />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <MainLayout>
                  <AllocationHistoryPage />
                </MainLayout>
              </ProtectedRoute>
            }
          />

          <Route path="/" element={<RootRedirect />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
