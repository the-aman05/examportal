import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const links = {
  student: [['/student', 'Exams'], ['/student/history', 'History']],
  teacher: [['/teacher', 'My Exams'], ['/teacher/questions', 'Question Bank']],
  admin: [['/admin', 'Admin'], ['/teacher', 'All Exams'], ['/teacher/questions', 'All Questions']],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="nav">
      <div className="nav-inner">
        <Link to="/" className="brand"><span className="brand-mark">E</span>ExamPortal</Link>
        {user && (
          <nav className="nav-links">
            {links[user.role].map(([to, label]) => (
              <NavLink key={to} to={to} end>{label}</NavLink>
            ))}
          </nav>
        )}
        <div className="nav-right">
          {user ? (
            <>
              <span className="who">{user.name} <span className={`role role-${user.role}`}>{user.role}</span></span>
              <button className="btn ghost sm" onClick={() => { logout(); navigate('/login'); }}>Log out</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register" className="btn sm">Sign up</NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
