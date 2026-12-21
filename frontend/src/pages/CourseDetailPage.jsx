import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  HelpCircle,
  PlayCircle,
  Users
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function CourseDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [enrollment, setEnrollment] = useState(null);
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [selectedQuizIdx, setSelectedQuizIdx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getCourse(id);
      setCourse(data.course);
      setLessons(data.lessons || []);
      setEnrollment(data.enrollment || null);
      setActiveLessonId((prev) => prev || data.lessons?.[0]?._id || null);
    } catch (err) {
      setError(err.message || 'Could not load course details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const activeLesson = lessons.find((l) => l._id === activeLessonId) || lessons[0] || null;
  const completedSet = new Set((enrollment?.completedLessonIds || []).map(String));

  const handleEnroll = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/courses/${id}` } } });
      return;
    }
    setActionBusy(true);
    setError('');
    setNotice('');
    try {
      const data = await api.enroll(id);
      setEnrollment(data.enrollment);
      setCourse((prev) =>
        prev ? { ...prev, enrollmentCount: (prev.enrollmentCount || 0) + 1 } : prev
      );
      setNotice('Enrolled successfully! Track your progress by completing each lesson.');
    } catch (err) {
      setError(err.message || 'Enrollment failed.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleComplete = async (lessonId) => {
    if (!enrollment) return;
    const nextDone = !completedSet.has(String(lessonId));
    setActionBusy(true);
    setError('');
    try {
      const data = await api.toggleLessonComplete(id, lessonId, nextDone);
      setEnrollment(data.enrollment);
    } catch (err) {
      setError(err.message || 'Could not update lesson progress.');
    } finally {
      setActionBusy(false);
    }
  };

  const LessonIcon = ({ type }) => {
    if (type === 'article') return <FileText size={16} />;
    if (type === 'quiz') return <HelpCircle size={16} />;
    return <PlayCircle size={16} />;
  };

  if (loading) return <div className="loading-state">Loading course player...</div>;
  if (error && !course) return <div className="alert alert-error">{error}</div>;
  if (!course) return null;

  const isFree = !course.price || Number(course.price) === 0;
  const activeDone = activeLesson ? completedSet.has(String(activeLesson._id)) : false;

  return (
    <div>
      <Link to="/" className="nav-link" style={{ display: 'inline-flex', marginBottom: 14, paddingLeft: 0 }}>
        <ArrowLeft size={16} />
        Back to Catalog
      </Link>

      <div className="card" style={{ padding: 24, marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
              <span className="tag">{course.category}</span>
              <span className="meta-stat" style={{ fontSize: '0.84rem', color: 'var(--text-light)' }}>
                <Users size={14} /> {course.enrollmentCount || 0} enrolled
              </span>
              <span className="meta-stat" style={{ fontSize: '0.84rem', color: 'var(--text-light)' }}>
                <Clock size={14} /> {course.totalDuration || 0} min
              </span>
            </div>

            <h1 style={{ margin: '0 0 8px', fontSize: '1.75rem', fontWeight: 800 }}>
              {course.title}
            </h1>
            <p style={{ margin: '0 0 10px', color: 'var(--text-muted)' }}>{course.description}</p>
            <div style={{ fontSize: '0.88rem', color: 'var(--text-light)' }}>
              Instructor: <strong>{course.instructorId?.name || 'CourseMaster Faculty'}</strong>
            </div>
          </div>

          <div style={{ minWidth: 220, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
            <div className={`price ${isFree ? 'free' : ''}`} style={{ fontSize: '1.4rem' }}>
              {isFree ? 'Free' : `₹${Number(course.price).toLocaleString('en-IN')}`}
            </div>

            {enrollment ? (
              <div style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 6 }}>
                  <span style={{ fontWeight: 600 }}>Your Progress</span>
                  <strong>{enrollment.progressPercent}%</strong>
                </div>
                <div className="progress-bar-track">
                  <div
                    className="progress-bar-fill"
                    style={{ width: `${enrollment.progressPercent}%` }}
                  />
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleEnroll}
                disabled={actionBusy}
                style={{ width: '100%' }}
              >
                {actionBusy ? 'Enrolling...' : 'Enroll Now'}
              </button>
            )}
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      <div className="detail-grid">
        <div>
          {activeLesson ? (
            <div>
              {activeLesson.contentType === 'video' && (
                <div className="player-box">
                  {activeLesson.mediaUrl ? (
                    <video
                      key={activeLesson._id}
                      controls
                      className="player-video"
                      src={activeLesson.mediaUrl}
                    />
                  ) : (
                    <div style={{ padding: 48, textAlign: 'center', color: '#cbd5e1' }}>
                      Video URL not attached for this lesson.
                    </div>
                  )}
                </div>
              )}

              <div className="player-article">
                <div className="section-header">
                  <div>
                    <span className="tag" style={{ textTransform: 'capitalize', marginBottom: 8 }}>
                      {activeLesson.contentType} · {activeLesson.duration} min
                    </span>
                    <h2 style={{ margin: '6px 0 0' }}>
                      {activeLesson.order}. {activeLesson.title}
                    </h2>
                  </div>

                  {enrollment && (
                    <button
                      type="button"
                      className={`btn btn-sm ${activeDone ? 'btn-success' : 'btn-secondary'}`}
                      onClick={() => handleToggleComplete(activeLesson._id)}
                      disabled={actionBusy}
                    >
                      {activeDone ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                      {activeDone ? 'Completed' : 'Mark Complete'}
                    </button>
                  )}
                </div>

                {activeLesson.body && (
                  <p style={{ color: 'var(--text-muted)', whiteSpace: 'pre-line' }}>
                    {activeLesson.body}
                  </p>
                )}

                {activeLesson.contentType === 'quiz' && activeLesson.quizOptions?.length > 0 && (
                  <div style={{ marginTop: 18 }}>
                    <h4 style={{ marginBottom: 10 }}>Knowledge Check</h4>
                    {activeLesson.quizOptions.map((opt, idx) => {
                      const picked = selectedQuizIdx === idx;
                      const stateClass = picked
                        ? opt.isCorrect
                          ? 'correct'
                          : 'wrong'
                        : '';
                      return (
                        <div
                          key={opt.label}
                          className={`quiz-option ${stateClass}`}
                          onClick={() => setSelectedQuizIdx(idx)}
                        >
                          <strong>{String.fromCharCode(65 + idx)}.</strong>
                          <span>{opt.label}</span>
                          {picked && (
                            <span style={{ marginLeft: 'auto', fontSize: '0.82rem', fontWeight: 700 }}>
                              {opt.isCorrect ? 'Correct!' : 'Try again'}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="card empty-state">
              No lessons have been added to this course yet.
            </div>
          )}
        </div>

        <aside className="card" style={{ padding: 16 }}>
          <h3 style={{ margin: '0 0 12px', fontSize: '1rem' }}>
            Course Curriculum ({lessons.length})
          </h3>
          <div className="lesson-list">
            {lessons.map((lesson) => {
              const done = completedSet.has(String(lesson._id));
              const isActive = activeLesson?._id === lesson._id;
              return (
                <button
                  key={lesson._id}
                  type="button"
                  className={`lesson-item ${isActive ? 'active' : ''} ${done ? 'done' : ''}`}
                  onClick={() => {
                    setActiveLessonId(lesson._id);
                    setSelectedQuizIdx(null);
                  }}
                >
                  {done ? (
                    <CheckCircle2 size={17} color="var(--success)" />
                  ) : (
                    <LessonIcon type={lesson.contentType} />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.88rem', fontWeight: 600 }}>
                      {lesson.order}. {lesson.title}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-light)' }}>
                      {lesson.contentType} · {lesson.duration} min
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
