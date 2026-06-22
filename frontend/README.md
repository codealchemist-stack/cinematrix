# 🎬 CineMatrix — Movie Recommender System

A production-grade full-stack app that demonstrates **Linear Algebra** concepts through
collaborative-filtering movie recommendations.

---

## Architecture

```
cinematrix/
├── backend/          ← Flask + NumPy + SQLite
│   ├── app.py
│   └── requirements.txt
└── frontend/         ← React 18 + Vite
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        └── components/
            ├── NavBar.jsx
            ├── UserSelector.jsx
            ├── RateMovies.jsx
            └── Recommendations.jsx
```

---

## Quick Start

### 1 — Backend (Python ≥ 3.10)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python app.py                   # starts on http://localhost:5000
```

The first run auto-creates and seeds `cinematrix.db` with 5 users, 15 movies, and
pre-seeded ratings.

### 2 — Frontend (Node ≥ 18)

```bash
cd frontend
npm install
npm run dev                     # starts on http://localhost:3000
```

Open http://localhost:3000 in your browser.

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/users` | List all users |
| GET | `/api/movies?genre=Sci-Fi` | List movies (optional genre filter) |
| GET | `/api/ratings/:user_id` | User's ratings dict |
| POST | `/api/rate` | `{user_id, movie_id, rating}` |
| GET | `/api/recommendations/:user_id` | Full LA pipeline + top-8 recs |
| GET | `/api/similarity-matrix` | Full cosine similarity matrix |
| GET | `/api/svd/:user_id` | U, Σ, Vᵀ matrices |

---

## Linear Algebra Pipeline

### Rating Matrix R  (`backend/app.py → build_rating_matrix`)
```
R ∈ ℝ^{5 × 15}  — rows = users, columns = movies, 0 = not rated
```

### Cosine Similarity  (`cosine_similarity_matrix`)
```
S[i,j] = (R[i] · R[j]) / (‖R[i]‖ · ‖R[j]‖)

Implemented as:
  R_norm = R / ‖R‖         (row-wise normalisation)
  S      = R_norm @ R_normᵀ
```

### SVD  (`svd_decomposition`)
```
R = U Σ Vᵀ

via np.linalg.svd — truncated to rank-3
  U  : user-latent matrix  (5 × 3)
  Σ  : singular values     (3,)
  Vᵀ : movie-latent matrix (3 × 15)
```

### Weighted Prediction  (`predict_ratings`)
```
R̂[u, m] = Σ_{v≠u} S[u,v] · R[v,m]
           ─────────────────────────
                Σ_{v≠u} |S[u,v]|
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3.10+, Flask 3, flask-cors |
| Math | NumPy (SVD, norms, matrix multiply) |
| Database | SQLite 3 (built-in) |
| Frontend | React 18, Vite 5 |
| Styling | Pure CSS (no framework) |