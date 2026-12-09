import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useDisplayPreferences } from './context/DisplayPreferences';
import { MedicationReminderProvider } from './context/MedicationReminderContext';
import AppLayout from './components/layout/AppLayout';

// Pages
import LandingPage from './pages/LandingPage';
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const PatientDashboard = lazy(() => import('./pages/PatientDashboard'));
const PatientProfile = lazy(() => import('./pages/PatientProfile'));
const PrescriptionUpload = lazy(() => import('./pages/PrescriptionUpload'));
const PrescriptionConfirmation = lazy(() => import('./pages/PrescriptionConfirmation'));
const HealthcarePreferences = lazy(() => import('./pages/HealthcarePreferences'));
const ProviderSearch = lazy(() => import('./pages/ProviderSearch'));
const PriceComparison = lazy(() => import('./pages/PriceComparison'));
const CarePlanDashboard = lazy(() => import('./pages/CarePlanDashboard'));
const TaskTracking = lazy(() => import('./pages/TaskTracking'));
const MedicationTracker = lazy(() => import('./pages/MedicationTracker'));
const PlanHistory = lazy(() => import('./pages/PlanHistory'));
const FamilySharing = lazy(() => import('./pages/FamilySharing'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const ProviderManagement = lazy(() => import('./pages/admin/ProviderManagement'));
const ServiceManagement = lazy(() => import('./pages/admin/ServiceManagement'));
const PriceManagement = lazy(() => import('./pages/admin/PriceManagement'));

function PageLoading() {
  const { t } = useDisplayPreferences();
  return (
    <p role="status" className="grid min-h-48 place-items-center text-sm font-medium text-slate-500">
      {t('পেজ লোড হচ্ছে…', 'Loading page…')}
    </p>
  );
}

function ProtectedRoute({ children, requiredRole }) {
  const { t } = useDisplayPreferences();
  const { isAuthenticated, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-xs text-slate-500 font-medium">
        {t('সেশন লোড হচ্ছে…', 'Loading session…')}
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && role !== requiredRole && role !== 'ADMIN') {
    return <Navigate to="/dashboard" replace />;
  }

  return <AppLayout><Suspense fallback={<PageLoading />}>{children}</Suspense></AppLayout>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <MedicationReminderProvider>
        <Routes>
          {/* Public / Non-sidebar routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Suspense fallback={<PageLoading />}><LoginPage /></Suspense>} />
          <Route path="/register" element={<Suspense fallback={<PageLoading />}><RegisterPage /></Suspense>} />

          {/* Patient & General Authenticated Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <PatientDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <PatientProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/prescriptions/upload"
            element={
              <ProtectedRoute>
                <PrescriptionUpload />
              </ProtectedRoute>
            }
          />
          <Route
            path="/prescriptions/:id/confirm"
            element={
              <ProtectedRoute>
                <PrescriptionConfirmation />
              </ProtectedRoute>
            }
          />
          <Route
            path="/preferences"
            element={
              <ProtectedRoute>
                <HealthcarePreferences />
              </ProtectedRoute>
            }
          />
          <Route
            path="/providers"
            element={
              <ProtectedRoute>
                <ProviderSearch />
              </ProtectedRoute>
            }
          />
          <Route
            path="/prices"
            element={
              <ProtectedRoute>
                <PriceComparison />
              </ProtectedRoute>
            }
          />
          <Route
            path="/plans"
            element={
              <ProtectedRoute>
                <CarePlanDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tasks"
            element={
              <ProtectedRoute>
                <TaskTracking />
              </ProtectedRoute>
            }
          />
          <Route
            path="/medications"
            element={
              <ProtectedRoute>
                <MedicationTracker />
              </ProtectedRoute>
            }
          />
          <Route
            path="/plans/history"
            element={
              <ProtectedRoute>
                <PlanHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/family"
            element={
              <ProtectedRoute>
                <FamilySharing />
              </ProtectedRoute>
            }
          />

          {/* Admin Protected Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/providers"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <ProviderManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/services"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <ServiceManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/prices"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <PriceManagement />
              </ProtectedRoute>
            }
          />

          {/* Fallback route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </MedicationReminderProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}
