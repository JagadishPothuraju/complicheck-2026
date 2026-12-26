import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import MainLayout from './layouts/MainLayout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Organizations from './pages/Organizations'
import Categories from './pages/Categories'
import Documents from './pages/Documents'
import Upload from './pages/Upload'
import DocumentDetail from './pages/DocumentDetail'
import ClassificationReview from './pages/ClassificationReview'
import ProcessingStatus from './pages/ProcessingStatus'
import ComplianceResults from './pages/ComplianceResults'
import KnowledgeBase from './pages/KnowledgeBase'

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="mt-3 text-sm text-slate-500">Loading session…</p>
        </div>
      </div>
    )
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />
}

function AppRoutes() {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="mt-3 text-sm text-slate-500">Loading CompliCheck…</p>
        </div>
      </div>
    )
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <Login />}
      />

      {[
        ['/dashboard', <Dashboard />],
        ['/organizations', <Organizations />],
        ['/categories', <Categories />],
        ['/documents', <Documents />],
        ['/upload', <Upload />],
        ['/documents/:documentId', <DocumentDetail />],
        ['/classification', <ClassificationReview />],
        ['/processing', <ProcessingStatus />],
        ['/results', <ComplianceResults />],
        ['/knowledge-base', <KnowledgeBase />],
      ].map(([path, element]) => (
        <Route
          key={path}
          path={path}
          element={
            <ProtectedRoute>
              <MainLayout>{element}</MainLayout>
            </ProtectedRoute>
          }
        />
      ))}

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
