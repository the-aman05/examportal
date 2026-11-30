import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/student/StudentDashboard';
import TakeExam from './pages/student/TakeExam';
import History from './pages/student/History';
import Result from './pages/Result';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import QuestionBank from './pages/teacher/QuestionBank';
import ExamForm from './pages/teacher/ExamForm';
import ExamAnalytics from './pages/teacher/ExamAnalytics';
import AdminDashboard from './pages/admin/AdminDashboard';

const home = { student: '/student', teacher: '/teacher', admin: '/admin' };

function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? home[user.role] : '/login'} replace />;
}

export default function App() {
  const { loading } = useAuth();
  if (loading) return <div className="center-screen">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<ProtectedRoute roles={['student']} />}>
            <Route path="/student" element={<StudentDashboard />} />
            <Route path="/student/history" element={<History />} />
            <Route path="/exam/:examId" element={<TakeExam />} />
          </Route>

          <Route element={<ProtectedRoute roles={['teacher', 'admin']} />}>
            <Route path="/teacher" element={<TeacherDashboard />} />
            <Route path="/teacher/questions" element={<QuestionBank />} />
            <Route path="/teacher/exams/new" element={<ExamForm />} />
            <Route path="/teacher/exams/:id/edit" element={<ExamForm />} />
            <Route path="/teacher/exams/:id/analytics" element={<ExamAnalytics />} />
          </Route>

          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/result/:attemptId" element={<Result />} />
          </Route>

          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </main>
    </>
  );
}
