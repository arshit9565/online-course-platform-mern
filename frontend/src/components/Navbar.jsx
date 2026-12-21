import { NavLink, Link, useNavigate } from 'react-router-dom';
import { BookOpen, GraduationCap, LayoutDashboard, LogOut, LogIn, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, isInstructor, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-icon">
            <GraduationCap size={20} />
          </span>
          CourseMaster
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <BookOpen size={16} />
            Catalog
          </NavLink>

          {isAuthenticated && (
            <NavLink
              to="/my-courses"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <GraduationCap size={16} />
              My Learning
            </NavLink>
          )}

          {isInstructor && (
            <NavLink
              to="/instructor"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <LayoutDashboard size={16} />
              Instructor
            </NavLink>
          )}

          {isAuthenticated ? (
            <>
              <span className="user-chip">
                {user.name}
                <span className={`role-badge ${user.role}`}>{user.role}</span>
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                <LogOut size={15} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary btn-sm">
                <LogIn size={15} />
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                <UserPlus size={15} />
                Sign Up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
