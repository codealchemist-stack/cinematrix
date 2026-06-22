import { useState } from "react";

// ── Colour helpers ──────────────────────────────────────────────────────────
function simColor(v) {
  const r = Math.round(255 * (1 - v));
  const g = Math.round(180 * v);
  return `rgb(${r},${g},60)`;
}

// ── Similarity Matrix panel ────────────────────────────────────────────────
function SimilarityPanel({ simMatrix, activeUserId }) {
  if (!simMatrix) return null;
  const { user_names, matrix } = simMatrix;

  return (
    <div className="la-panel">
      <div className="la-panel-header">
        <span className="la-icon">📊</span>
        <div>
          <div className="la-title">Cosine Similarity Matrix S</div>
          <div className="la-formula">S[i,j] = uᵢ · uⱼ / (‖uᵢ‖ · ‖uⱼ‖)</div>
        </div>
      </div>
      <div className="sim-table-wrap">
        <table className="sim-table">
          <thead>
            <tr>
              <th></th>
              {user_names.map(n => <th key={n}>{n}</th>)}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, i) => (
              <tr key={user_names[i]}>
                <td className="row-label">{user_names[i]}</td>
                {row.map((v, j) => (
                  <td
                    key={j}
                    className="sim-cell"
                    style={{ background: simColor(v), color: "#fff" }}
                    title={`${user_names[i]} ↔ ${user_names[j]}: ${v.toFixed(3)}`}
                  >
                    {v.toFixed(2)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Mini heatmap (CSS grid) */}
      <div className="heatmap-grid" style={{ gridTemplateColumns: `repeat(${user_names.length}, 1fr)` }}>
        {matrix.flat().map((v, i) => (
          <div key={i} className="heatmap-cell" style={{ background: simColor(v) }} />
        ))}
      </div>
    </div>
  );
}

// ── SVD panel ──────────────────────────────────────────────────────────────
function SVDPanel({ svdData }) {
  const [activeMatrix, setActiveMatrix] = useState("U");
  if (!svdData) return null;
  const { U, sigma, Vt, variance_explained, user_names, movie_titles } = svdData;

  const matrices = {
    U: {
      label: "U – User Features",
      rows: user_names,
      data: U,
      desc: "Each row = a user represented in latent feature space.",
    },
    Σ: {
      label: "Σ – Singular Values",
      rows: sigma.map((s, i) => `σ${i + 1}`),
      data: sigma.map((s, i) => [s, variance_explained[i]]),
      desc: "Diagonal — importance of each latent dimension.",
    },
    Vt: {
      label: "Vᵀ – Movie Features",
      rows: [`Component 1`, `Component 2`, `Component 3`],
      data: Vt,
      desc: "Each column = a movie in latent space (transposed).",
    },
  };

  const m = matrices[activeMatrix];

  return (
    <div className="la-panel">
      <div className="la-panel-header">
        <span className="la-icon">🔢</span>
        <div>
          <div className="la-title">SVD: R = U Σ Vᵀ</div>
          <div className="la-formula">Rank-3 approximation via power iteration</div>
        </div>
      </div>

      <div className="sigma-bar-wrap">
        {sigma.map((s, i) => (
          <div key={i} className="sigma-bar">
            <div className="sigma-bar-label">σ{i + 1} = {s.toFixed(2)}</div>
            <div className="sigma-track">
              <div className="sigma-fill" style={{ width: `${variance_explained[i]}%` }} />
            </div>
            <div className="sigma-pct">{variance_explained[i].toFixed(1)}% var.</div>
          </div>
        ))}
      </div>

      <div className="matrix-tabs">
        {Object.keys(matrices).map(k => (
          <button
            key={k}
            className={`matrix-tab ${activeMatrix === k ? "active" : ""}`}
            onClick={() => setActiveMatrix(k)}
          >
            {k}
          </button>
        ))}
      </div>

      <div className="matrix-desc">{m.desc}</div>

      <div className="matrix-scroll">
        <table className="matrix-table">
          <tbody>
            {m.data.map((row, i) => (
              <tr key={i}>
                <td className="row-label">{m.rows[i]}</td>
                {(Array.isArray(row) ? row : [row]).map((v, j) => (
                  <td
                    key={j}
                    className="matrix-cell"
                    style={{ background: `rgba(99,102,241,${Math.abs(v) / 2})` }}
                  >
                    {Number(v).toFixed(3)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Dot Product panel ──────────────────────────────────────────────────────
function DotProductPanel({ recs }) {
  if (!recs || !recs.recommendations?.length) return null;
  const r    = recs.recommendations[0];
  const user = recs.user_name;
  const nb   = recs.best_neighbor;

  return (
    <div className="la-panel">
      <div className="la-panel-header">
        <span className="la-icon">⚡</span>
        <div>
          <div className="la-title">Dot Product Breakdown</div>
          <div className="la-formula">u · v = Σ uᵢvᵢ = ‖u‖ · ‖v‖ · cos θ</div>
        </div>
      </div>
      <div className="dot-grid">
        <div className="dot-card">
          <div className="dot-label">u · v</div>
          <div className="dot-value">{r.dot_product}</div>
          <div className="dot-sub">Raw dot product between {user} and {nb.name}</div>
        </div>
        <div className="dot-card">
          <div className="dot-label">‖u‖</div>
          <div className="dot-value">{r.norm_u}</div>
          <div className="dot-sub">L2 norm of {user}'s rating vector</div>
        </div>
        <div className="dot-card">
          <div className="dot-label">‖v‖</div>
          <div className="dot-value">{r.norm_v}</div>
          <div className="dot-sub">L2 norm of {nb.name}'s rating vector</div>
        </div>
        <div className="dot-card highlight">
          <div className="dot-label">cos θ</div>
          <div className="dot-value">{r.cosine_sim}</div>
          <div className="dot-sub">Cosine similarity = {(r.cosine_sim * 100).toFixed(1)}% alignment</div>
        </div>
      </div>
    </div>
  );
}

// ── Recommendation cards ───────────────────────────────────────────────────
function RecCards({ recs }) {
  if (!recs?.recommendations?.length) return (
    <p className="empty-msg">No recommendations available — try rating more movies!</p>
  );

  return (
    <div className="rec-grid">
      {recs.recommendations.map((r, i) => (
        <div key={r.movie_id} className="rec-card">
          <div className="rec-rank">#{i + 1}</div>
          <div className="rec-poster">{r.poster}</div>
          <div className="rec-info">
            <div className="rec-title">{r.title}</div>
            <div className="rec-meta">
              <span className="genre-tag">{r.genre}</span>
              <span className="movie-year">{r.year}</span>
            </div>
            <div className="rec-score-row">
              <div className="rec-score">
                <div className="score-bar-track">
                  <div className="score-bar-fill" style={{ width: `${r.confidence}%` }} />
                </div>
                <span className="score-value">{r.predicted_score.toFixed(2)} / 5</span>
              </div>
              <span className="confidence-badge">{r.confidence}% confidence</span>
            </div>
            <div className="rec-reason">
              👤 <strong>{r.similar_user}</strong> also loved this
              <span className="sim-chip">cos θ = {r.similarity.toFixed(3)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main export ────────────────────────────────────────────────────────────
export default function Recommendations({ recs, simMatrix, svdData, activeUser, loading }) {
  if (!activeUser) return (
    <div className="page center-msg"><p>⬅ Please select a user first.</p></div>
  );

  if (loading) return (
    <div className="page center-msg">
      <div className="loader">⏳ Running linear algebra pipeline…</div>
    </div>
  );

  if (!recs) return (
    <div className="page center-msg">
      <p>Click <strong>✨ Get Recommendations</strong> in the top bar to run the pipeline.</p>
    </div>
  );

  return (
    <div className="page recs-page">
      <div className="page-header">
        <h1>Recommendations for {activeUser.avatar} {activeUser.name}</h1>
        <p>
          Most similar to <strong>{recs.best_neighbor?.name}</strong>{" "}
          (cos θ = {recs.best_neighbor?.similarity.toFixed(3)})
        </p>
      </div>

      <div className="recs-layout">
        <div className="la-column">
          <SimilarityPanel simMatrix={simMatrix} activeUserId={activeUser.id} />
          <SVDPanel svdData={svdData} />
          <DotProductPanel recs={recs} />
        </div>
        <div className="recs-column">
          <h2 className="section-title">🎯 Predicted Movies You'll Love</h2>
          <RecCards recs={recs} />
        </div>
      </div>
    </div>
  );
}