const FORMULA_CARDS = [
  {
    icon: "📐",
    title: "Rating Matrix R",
    formula: "R ∈ ℝ^{n×m}",
    desc: "Each row is a user vector in ℝᵐ. Zero entries mean 'not rated'.",
  },
  {
    icon: "📏",
    title: "Cosine Similarity",
    formula: "S[i,j] = uᵢ·uⱼ / (‖uᵢ‖ · ‖uⱼ‖)",
    desc: "Measures angle between user vectors. 1 = identical taste, 0 = orthogonal.",
  },
  {
    icon: "🔢",
    title: "SVD Decomposition",
    formula: "R = U Σ Vᵀ",
    desc: "Extracts latent features. U = user factors, Σ = importance, Vᵀ = movie factors.",
  },
  {
    icon: "🎯",
    title: "Weighted Prediction",
    formula: "R̂ = S · R  /  ΣS",
    desc: "Matrix multiply similarity weights × ratings to predict unseen scores.",
  },
];

export default function UserSelector({ users, onSelect, activeUser }) {
  return (
    <div className="page user-page">
      <div className="page-header">
        <h1>Choose Your Profile</h1>
        <p>Select a user to start rating movies and receiving personalised recommendations.</p>
      </div>

      <div className="user-grid">
        {users.map(u => (
          <button
            key={u.id}
            className={`user-card ${activeUser?.id === u.id ? "selected" : ""}`}
            onClick={() => onSelect(u)}
          >
            <span className="user-avatar">{u.avatar}</span>
            <span className="user-name">{u.name}</span>
            {activeUser?.id === u.id && <span className="check-badge">✓ Active</span>}
          </button>
        ))}
      </div>

      <h2 className="section-title">How It Works — The Linear Algebra</h2>
      <div className="formula-grid">
        {FORMULA_CARDS.map(f => (
          <div key={f.title} className="formula-card">
            <div className="formula-icon">{f.icon}</div>
            <div className="formula-title">{f.title}</div>
            <code className="formula-math">{f.formula}</code>
            <p className="formula-desc">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}