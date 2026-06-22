import { useState, useEffect, useCallback } from "react";
import UserSelector from "./components/UserSelector";
import RateMovies from "./components/RateMovies";
import Recommendations from "./components/Recommendations";
import NavBar from "./components/NavBar";

const API = "http://localhost:5000/api";

export default function App() {
  const [tab, setTab]           = useState("users");
  const [users, setUsers]       = useState([]);
  const [movies, setMovies]     = useState([]);
  const [activeUser, setActiveUser] = useState(null);
  const [ratings, setRatings]   = useState({});    // { movie_id: rating }
  const [recs, setRecs]         = useState(null);
  const [simMatrix, setSimMatrix] = useState(null);
  const [svdData, setSvdData]   = useState(null);
  const [loading, setLoading]   = useState(false);

  // ── fetch helpers ──────────────────────────────────────────────────────────
  useEffect(() => {
    fetch(`${API}/users`).then(r => r.json()).then(setUsers);
    fetch(`${API}/movies`).then(r => r.json()).then(setMovies);
  }, []);

  const loadUser = useCallback(async (user) => {
    setActiveUser(user);
    const r = await fetch(`${API}/ratings/${user.id}`);
    setRatings(await r.json());
    setRecs(null);
    setTab("rate");
  }, []);

  const submitRating = useCallback(async (movieId, rating) => {
    if (!activeUser) return;
    await fetch(`${API}/rate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: activeUser.id, movie_id: movieId, rating }),
    });
    setRatings(prev => ({ ...prev, [movieId]: rating }));
  }, [activeUser]);

  const loadRecommendations = useCallback(async () => {
    if (!activeUser) return;
    setLoading(true);
    const [recsRes, simRes, svdRes] = await Promise.all([
      fetch(`${API}/recommendations/${activeUser.id}`),
      fetch(`${API}/similarity-matrix`),
      fetch(`${API}/svd/${activeUser.id}`),
    ]);
    setRecs(await recsRes.json());
    setSimMatrix(await simRes.json());
    setSvdData(await svdRes.json());
    setLoading(false);
    setTab("recs");
  }, [activeUser]);

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <div className="app-shell">
      <NavBar
        tab={tab}
        setTab={setTab}
        activeUser={activeUser}
        onGetRecs={loadRecommendations}
        loading={loading}
        ratedCount={Object.keys(ratings).length}
      />

      {tab === "users" && (
        <UserSelector users={users} onSelect={loadUser} activeUser={activeUser} />
      )}
      {tab === "rate" && (
        <RateMovies
          movies={movies}
          ratings={ratings}
          onRate={submitRating}
          activeUser={activeUser}
        />
      )}
      {tab === "recs" && (
        <Recommendations
          recs={recs}
          simMatrix={simMatrix}
          svdData={svdData}
          activeUser={activeUser}
          loading={loading}
        />
      )}
    </div>
  );
}