import { useState } from 'react';
import { Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';

const home = { student: '/student', teacher: '/teacher', admin: '/admin' };

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={home[user.role]} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const u = await login(form.email, form.password);
      navigate(location.state?.from?.pathname || home[u.role], { replace: true });
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  };

  return (
    <div className="auth-card card">
      <h1>Welcome back</h1>
      <p className="muted">Log in to take or manage exams.</p>
      <Alert>{error}</Alert>
      <form onSubmit={submit} className="stack">
        <label>Email<input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
        <label>Password<input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></label>
        <button className="btn" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p className="muted small">No account? <Link to="/register">Sign up</Link></p>
      <details className="small muted demo">
        <summary>Demo logins (after <code>npm run seed</code>)</summary>
        <div>admin@exam.com / admin123<br />teacher@exam.com / teacher123<br />student@exam.com / student123</div>
      </details>
    </div>
  );
}
