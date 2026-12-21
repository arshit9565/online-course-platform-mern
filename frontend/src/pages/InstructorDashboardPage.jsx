import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, BookOpen } from 'lucide-react';
import { api } from '../api/client';

const INITIAL_COURSE_FORM = {
  title: '',
  description: '',
  category: 'Web Development',
  price: 999,
  thumbnailUrl: '',
  isPublished: true
};

const INITIAL_LESSON_FORM = {
  title: '',
  contentType: 'video',
  mediaUrl: '',
  body: '',
  duration: 15
};

export default function InstructorDashboardPage() {
  const [courses, setCourses] = useState([]);
  const [summary, setSummary] = useState({
    totalCourses: 0,
    publishedCourses: 0,
    totalLessons: 0,
    totalEnrollments: 0
  });
  const [courseForm, setCourseForm] = useState(INITIAL_COURSE_FORM);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [lessonForm, setLessonForm] = useState(INITIAL_LESSON_FORM);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.instructorCourses();
      setCourses(data.items || []);
      setSummary(data.summary);
      if (data.items?.length > 0 && !selectedCourseId) {
        setSelectedCourseId(data.items[0]._id);
      }
    } catch (err) {
      setError(err.message || 'Could not load instructor dashboard.');
    } finally {
      setLoading(false);
    }
  }, [selectedCourseId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = await api.createCourse({
        ...courseForm,
        price: Number(courseForm.price) || 0
      });
      setNotice(`Created course "${data.course.title}".`);
      setCourseForm(INITIAL_COURSE_FORM);
      setSelectedCourseId(data.course._id);
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Could not create course.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddLesson = async (e) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = await api.addLesson(selectedCourseId, {
        ...lessonForm,
        duration: Number(lessonForm.duration) || 10
      });
      setNotice(`Added lesson "${data.lesson.title}".`);
      setLessonForm(INITIAL_LESSON_FORM);
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Could not add lesson.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCourse = async (courseId, title) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await api.deleteCourse(courseId);
      setNotice(`Deleted course "${title}".`);
      if (selectedCourseId === courseId) setSelectedCourseId('');
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Could not delete course.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="section-header">
        <div>
          <h1 style={{ margin: 0 }}>Instructor Dashboard</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted)' }}>
            Create courses, attach lessons, and monitor student enrollments.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      <div className="stats-grid">
        <div className="card stat-card">
          <div className="stat-label">Total Courses</div>
          <div className="stat-value">{summary.totalCourses}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Published</div>
          <div className="stat-value">{summary.publishedCourses}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Total Lessons</div>
          <div className="stat-value">{summary.totalLessons}</div>
        </div>
        <div className="card stat-card">
          <div className="stat-label">Total Enrollments</div>
          <div className="stat-value">{summary.totalEnrollments}</div>
        </div>
      </div>

      <div className="form-row" style={{ marginBottom: 24, alignItems: 'start' }}>
        <section className="card" style={{ padding: 20 }}>
          <h2 style={{ margin: '0 0 14px', fontSize: '1.1rem' }}>Create New Course</h2>
          <form onSubmit={handleCreateCourse}>
            <div className="form-group">
              <label className="form-label">Course Title</label>
              <input
                className="input"
                value={courseForm.title}
                onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                placeholder="e.g. FastAPI Microservices"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Category</label>
                <select
                  className="select"
                  value={courseForm.category}
                  onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })}
                >
                  <option value="Web Development">Web Development</option>
                  <option value="AI & ML">AI &amp; ML</option>
                  <option value="Databases">Databases</option>
                  <option value="DevOps">DevOps</option>
                  <option value="Architecture">Architecture</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Price (INR)</label>
                <input
                  type="number"
                  min="0"
                  className="input"
                  value={courseForm.price}
                  onChange={(e) => setCourseForm({ ...courseForm, price: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                rows={3}
                className="textarea"
                value={courseForm.description}
                onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                placeholder="Describe what students will learn..."
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Thumbnail URL (optional)</label>
              <input
                className="input"
                value={courseForm.thumbnailUrl}
                onChange={(e) => setCourseForm({ ...courseForm, thumbnailUrl: e.target.value })}
                placeholder="https://..."
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, fontSize: '0.9rem' }}>
              <input
                type="checkbox"
                checked={courseForm.isPublished}
                onChange={(e) => setCourseForm({ ...courseForm, isPublished: e.target.checked })}
              />
              Publish immediately in catalog
            </label>

            <button type="submit" className="btn btn-primary" disabled={busy}>
              <Plus size={16} />
              Create Course
            </button>
          </form>
        </section>

        <section className="card" style={{ padding: 20 }}>
          <h2 style={{ margin: '0 0 14px', fontSize: '1.1rem' }}>Add Lesson to Course</h2>
          <form onSubmit={handleAddLesson}>
            <div className="form-group">
              <label className="form-label">Select Course</label>
              <select
                className="select"
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                required
              >
                <option value="">-- Choose a course --</option>
                {courses.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Lesson Title</label>
              <input
                className="input"
                value={lessonForm.title}
                onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                placeholder="e.g. JWT Authentication Deep Dive"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Content Type</label>
                <select
                  className="select"
                  value={lessonForm.contentType}
                  onChange={(e) => setLessonForm({ ...lessonForm, contentType: e.target.value })}
                >
                  <option value="video">Video</option>
                  <option value="article">Article</option>
                  <option value="quiz">Quiz</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Duration (min)</label>
                <input
                  type="number"
                  min="1"
                  className="input"
                  value={lessonForm.duration}
                  onChange={(e) => setLessonForm({ ...lessonForm, duration: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Media URL (for video lessons)</label>
              <input
                className="input"
                value={lessonForm.mediaUrl}
                onChange={(e) => setLessonForm({ ...lessonForm, mediaUrl: e.target.value })}
                placeholder="https://cdn.example.com/lesson.mp4"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Summary / Article Body</label>
              <textarea
                rows={3}
                className="textarea"
                value={lessonForm.body}
                onChange={(e) => setLessonForm({ ...lessonForm, body: e.target.value })}
                placeholder="Optional lesson notes or article text..."
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy || !selectedCourseId}
            >
              <Plus size={16} />
              Add Lesson
            </button>
          </form>
        </section>
      </div>

      <section className="card" style={{ padding: 20 }}>
        <h2 style={{ margin: '0 0 14px', fontSize: '1.1rem' }}>Your Courses &amp; Enrollment Counts</h2>
        {loading ? (
          <div className="loading-state">Loading courses...</div>
        ) : courses.length === 0 ? (
          <div className="empty-state">No courses yet. Create your first course above.</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Lessons</th>
                  <th>Enrollments</th>
                  <th>Price</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {courses.map((course) => (
                  <tr key={course._id}>
                    <td style={{ fontWeight: 600 }}>{course.title}</td>
                    <td>{course.category}</td>
                    <td>
                      <span
                        className="tag"
                        style={{
                          background: course.isPublished ? 'var(--success-soft)' : 'var(--warning-soft)',
                          color: course.isPublished ? 'var(--success)' : 'var(--warning)'
                        }}
                      >
                        {course.isPublished ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td>{course.lessonCount || 0}</td>
                    <td><strong>{course.enrollmentCount || 0}</strong></td>
                    <td>{course.price === 0 ? 'Free' : `₹${course.price}`}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Link to={`/courses/${course._id}`} className="btn btn-secondary btn-sm">
                          <BookOpen size={14} /> View
                        </Link>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={busy}
                          onClick={() => handleDeleteCourse(course._id, course.title)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
