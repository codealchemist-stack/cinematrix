export default function NavBar({ tab, setTab, activeUser, onGetRecs, loading, ratedCount }) {
  const tabs = [
    { id: "users", label: "👤 Users" },
    { id: "rate",  label: "⭐ Rate Movies" },
    { id: "recs",  label: "🎯 Recommendations" },
  ];

  return (
    <header className="navbar">
      <div className="navbar-brand">
        <span className="brand-icon">🎬</span>
        <span className="brand-name">CineMatrix</span>
        <span className="brand-sub">Linear Algebra Recommender</span>
      </div>

      <nav className="navbar-tabs">
        {tabs.map(t => (
          <button
            key={t.id}
            className={`tab-btn ${tab === t.id ? "active" : ""}`}
            onClick={() => setTab(t.id)}
            disabled={t.id !== "users" && !activeUser}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <div className="navbar-right">
        {activeUser && (
          <span className="active-user-chip">
            {activeUser.avatar} {activeUser.name}
            {ratedCount > 0 && <span className="rated-badge">{ratedCount}</span>}
          </span>
        )}
        {activeUser && (
          <button
            className="get-recs-btn"
            onClick={onGetRecs}
            disabled={loading || ratedCount === 0}
          >
            {loading ? "⏳ Computing…" : "✨ Get Recommendations"}
          </button>
        )}
      </div>
    </header>
  );
}