import { useState } from "react";

const GENRES = ["All", "Sci-Fi", "Action", "Drama", "Thriller", "Crime", "Animation"];

function StarRating({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="star-rating">
      {[1, 2, 3, 4, 5].map(s => (
        <button
          key={s}
          className={`star ${s <= (hover || value) ? "filled" : ""}`}
          onMouseEnter={() => setHover(s)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(s)}
          title={`Rate ${s}`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export default function RateMovies({ movies, ratings, onRate, activeUser }) {
  const [genre, setGenre] = useState("All");

  if (!activeUser) {
    return (
      <div className="page center-msg">
        <p>⬅ Please select a user first.</p>
      </div>
    );
  }

  const filtered = genre === "All"
    ? movies
    : movies.filter(m => m.genre === genre);

  const ratedCount = Object.keys(ratings).length;
  const progress   = Math.round((ratedCount / movies.length) * 100);

  return (
    <div className="page rate-page">
      <div className="page-header">
        <h1>Rate Movies</h1>
        <p>
          Rating as <strong>{activeUser.avatar} {activeUser.name}</strong>.
          Each rating updates the rating matrix <strong>R</strong> in real-time.
        </p>
      </div>

      {/* Progress bar */}
      <div className="progress-bar-wrap">
        <div className="progress-label">
          {ratedCount} / {movies.length} movies rated
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="progress-pct">{progress}%</div>
      </div>

      {/* Genre filter */}
      <div className="genre-filter">
        {GENRES.map(g => (
          <button
            key={g}
            className={`genre-btn ${genre === g ? "active" : ""}`}
            onClick={() => setGenre(g)}
          >
            {g}
          </button>
        ))}
      </div>

      {/* Movie cards */}
      <div className="movie-grid">
        {filtered.map(m => (
          <div key={m.id} className={`movie-card ${ratings[m.id] ? "rated" : ""}`}>
            <div className="movie-poster">{m.poster}</div>
            <div className="movie-info">
              <div className="movie-title">{m.title}</div>
              <div className="movie-meta">
                <span className="genre-tag">{m.genre}</span>
                <span className="movie-year">{m.year}</span>
              </div>
            </div>
            <div className="movie-rating-area">
              <StarRating
                value={ratings[m.id] || 0}
                onChange={v => onRate(m.id, v)}
              />
              {ratings[m.id] && (
                <span className="rated-label">Rated {ratings[m.id]}/5</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}