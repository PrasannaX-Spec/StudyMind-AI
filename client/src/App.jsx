import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import NoteViewer from './pages/NoteViewer';
import FlashcardStudy from './pages/FlashcardStudy';
import QuizTaking from './pages/QuizTaking';

// Protected Route wrapper component
const ProtectedRoute = ({ children }) => {
  const { token, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-darkBg flex items-center justify-center text-slate-400">
        Authenticating session...
      </div>
    );
  }
  
  return token ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-darkBg">
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected Workspace Routes */}
            <Route path="/" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            
            <Route path="/subject/:subjectId" element={
              <ProtectedRoute>
                <NoteViewer />
              </ProtectedRoute>
            } />

            <Route path="/study" element={
              <ProtectedRoute>
                <FlashcardStudy />
              </ProtectedRoute>
            } />

            <Route path="/quiz/:quizId" element={
              <ProtectedRoute>
                <QuizTaking />
              </ProtectedRoute>
            } />

            {/* Catch-all fallback */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
