import { Link } from 'react-router-dom';
import { BookOpen, Clock, Users } from 'lucide-react';

export default function CourseCard({ course }) {
  const isFree = !course.price || Number(course.price) === 0;

  return (
    <Link to={`/courses/${course._id}`} className="card course-card">
      <img
        src={course.thumbnailUrl}
        alt={course.title}
        className="course-thumb"
        loading="lazy"
      />
      <div className="course-body">
        <div className="course-meta-row">
          <span className="tag">{course.category}</span>
          <span className={`price ${isFree ? 'free' : ''}`}>
            {isFree ? 'Free' : `₹${Number(course.price).toLocaleString('en-IN')}`}
          </span>
        </div>

        <h3 className="course-title">{course.title}</h3>
        <p className="course-desc">{course.description}</p>

        <div className="course-footer">
          <span className="meta-stat">
            <BookOpen size={14} />
            {course.lessonCount || 0} lessons
          </span>
          <span className="meta-stat">
            <Clock size={14} />
            {course.totalDuration || 0}m
          </span>
          <span className="meta-stat">
            <Users size={14} />
            {course.enrollmentCount || 0}
          </span>
        </div>
      </div>
    </Link>
  );
}
