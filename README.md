# 🎬 CineMatrix — Movie Recommender System

A production-grade full-stack movie recommender that demonstrates **Linear Algebra** concepts through collaborative filtering — SVD decomposition, cosine similarity, and weighted rating prediction — all visualized live in the browser.

---

## ✨ Features

- **User-based collaborative filtering** — predicts ratings from similar users' preferences
- **Live cosine similarity matrix** — colour-coded heatmap showing user-to-user alignment
- **SVD visualizer** — interactive U, Σ, Vᵀ matrix explorer with variance-explained bars
- **Dot product breakdown** — shows raw dot product, L2 norms, and cosine angle per recommendation
- **Star rating UI** — rate any of 15 movies across 6 genres; updates the matrix in real-time
- **Genre filter** — browse movies by Sci-Fi, Action, Drama, Thriller, Crime, Animation
- **Confidence scores** — each recommendation shows predicted score and confidence %

---

## 🏗 Architecture

```
cinematrix/
├── backend/
│   ├── app.py              # Flask API + NumPy math pipeline
│   ├── requirements.txt
│   └── cinematrix.db       # Auto-created SQLite (5 users, 15 movies)
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx             # Root — state, routing, API calls
        ├── index.css           # Global dark theme
        └── components/
            ├── NavBar.jsx          # Tab bar + Get Recommendations button
            ├── UserSelector.jsx    # User picker cards
            ├── RateMovies.jsx      # Star rating UI + genre filter
            └── Recommendations.jsx # Rec cards + LA panels
```

---

## 🧮 Linear Algebra Pipeline

### 1. Rating Matrix R
```
R ∈ ℝ^{5 × 15}  — rows = users, columns = movies, 0 = not rated
```

### 2. Cosine Similarity
```
S[i,j] = (R[i] · R[j]) / (‖R[i]‖ · ‖R[j]‖)

Implementation:
  R_norm = R / ‖R‖         (row-wise normalisation)
  S      = R_norm @ R_normᵀ
```

### 3. SVD (rank-3 truncated)
```
R = U Σ Vᵀ   via np.linalg.svd

  U  : user–latent matrix   (5 × 3)
  Σ  : singular values      (3,)
  Vᵀ : movie–latent matrix  (3 × 15)
```

### 4. Weighted Prediction
```
R̂[u, m] = Σ_{v≠u} S[u,v] · R[v,m]
           ─────────────────────────
                Σ_{v≠u} |S[u,v]|
```

---

## 🚀 Quick Start

### Backend (Python ≥ 3.10)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python app.py                   # → http://localhost:5000
```

The first run auto-creates `cinematrix.db` with 5 users, 15 movies, and pre-seeded ratings.

### Frontend (Node ≥ 18)

```bash
cd frontend
npm install
npm run dev                     # → http://localhost:3000
```

---

## 🖥 How to Use

1. **Select a user** from the Users tab (Alice, Bob, Carol, Dave, Eve)
2. **Rate movies** — click stars on any movie; updates matrix R live
3. **Click ✨ Get Recommendations** in the nav bar
4. **Explore the panels:**
   - Cosine Similarity Matrix with interactive heatmap
   - SVD decomposition with U / Σ / Vᵀ tabs and variance bars
   - Dot product breakdown for the top recommendation
   - Ranked recommendation cards with confidence scores

---

## 📡 API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/users` | List all users |
| GET | `/api/movies?genre=Sci-Fi` | Movies (optional genre filter) |
| GET | `/api/ratings/:user_id` | User's ratings dict |
| POST | `/api/rate` | `{user_id, movie_id, rating}` |
| GET | `/api/recommendations/:user_id` | Full LA pipeline + top-8 recs |
| GET | `/api/similarity-matrix` | Full cosine similarity matrix |
| GET | `/api/svd/:user_id` | U, Σ, Vᵀ matrices + variance explained |

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, pure CSS |
| Backend | Python 3.10+, Flask 3, flask-cors |
| Math | NumPy (SVD, dot products, L2 norms) |
| Database | SQLite 3 (auto-seeded) |

---

## 📂 Project Structure (pushed files only)

```
frontend/
├── src/
│   ├── App.jsx
│   ├── index.css
│   └── components/
│       ├── NavBar.jsx
│       ├── UserSelector.jsx
│       ├── RateMovies.jsx
│       └── Recommendations.jsx
├── public/         (icons)
├── index.html
├── package.json
└── vite.config.js
backend/
├── app.py
└── requirements.txt
```

> `node_modules/`, `dist/`, and `cinematrix.db` are excluded via `.gitignore`.
