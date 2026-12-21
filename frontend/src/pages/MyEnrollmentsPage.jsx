import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

export default function MyEnrollmentsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .myEnrollments()
      .then((data) => setItems(data.items || []))
      .catch((err) => setError(err.message || 'Could not load enrollments.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-state">Loading your enrolled courses...</div>;

  return (
    <div>
      <div className="section-header">
        <div>
          <h1 style={{ margin: 0 }}>My Learning</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted)' }}>
            Resume where you left off and track your completion progress.
          </p>
        </div>
        <Link to="/" className="btn btn-secondary btn-sm">
          Browse Catalog
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {items.length === 0 ? (
        <div className="card empty-state">
          <h3>You are not enrolled in any courses yet</h3>
          <p>Explore the catalog and enroll in your first course to track progress.</p>
          <Link to="/" className="btn btn-primary btn-sm">
            Explore Courses
          </Link>
        </div>
      ) : (
        <div className="course-grid">
          {items.map((item) => {
            const course = item.courseId;
            return (
              <Link
                key={item._id}
                to={`/courses/${course._id}`}
                className="card course-card"
              >
                <img src={course.thumbnailUrl} alt={course.title} className="course-thumb" />
                <div className="course-body">
                  <span className="tag" style={{ width: 'fit-content' }}>
                    {course.category}
                  </span>
                  <h3 className="course-title">{course.title}</h3>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-light)' }}>
                    {item.completedLessonIds?.length || 0} / {item.totalLessons || 0} lessons completed
                  </div>
                  <div className="progress-bar-track">
                    <div
                      className="progress-bar-fill"
                      style={{ width: `${item.progressPercent || 0}%` }}
                    />
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--primary)' }}>
                    {item.progressPercent || 0}% Complete
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
