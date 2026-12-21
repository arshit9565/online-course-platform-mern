import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '../api/client';
import CourseCard from '../components/CourseCard';
import Pagination from '../components/Pagination';

export default function CatalogPage() {
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 6, totalCount: 0, totalPages: 1 });
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Debounce live search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    api
      .listCourses({ search, category, page, limit: 6 })
      .then((data) => {
        if (!active) return;
        setCourses(data.items || []);
        setPagination(data.pagination);
        if (data.categories) setCategories(data.categories);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Failed to load courses.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, category, page]);

  const handleCategoryChange = (cat) => {
    setCategory(cat);
    setPage(1);
  };

  return (
    <div>
      <section className="hero">
        <h1>Learn Full-Stack Engineering, AI &amp; Cloud</h1>
        <p>
          Explore curated courses with structured video lessons, technical articles, interactive
          quizzes, and live progress tracking powered by the MERN stack.
        </p>
      </section>

      <div className="filter-bar">
        <div className="search-input-wrap">
          <Search size={18} className="search-icon" />
          <input
            type="search"
            className="input"
            placeholder="Search courses by title, topic, or description..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search courses"
          />
        </div>

        <div className="category-pills">
          {['All', ...categories].map((cat) => (
            <button
              key={cat}
              type="button"
              className={`pill ${category === cat ? 'active' : ''}`}
              onClick={() => handleCategoryChange(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-state">Loading course catalog...</div>
      ) : courses.length === 0 ? (
        <div className="card empty-state">
          <h3>No matching courses found</h3>
          <p>Try adjusting your search keywords or selecting another category.</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSearchInput('');
              setSearch('');
              setCategory('All');
              setPage(1);
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="course-grid">
            {courses.map((course) => (
              <CourseCard key={course._id} course={course} />
            ))}
          </div>
          <Pagination pagination={pagination} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
