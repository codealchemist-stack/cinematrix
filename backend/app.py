"""
CineMatrix Backend - Flask API Server
Movie Recommender System using Linear Algebra (NumPy)

Endpoints:
  GET  /api/users                   - List all users
  GET  /api/movies                  - List all movies (optionally filter by genre)
  GET  /api/ratings/<user_id>       - Get all ratings for a user
  POST /api/rate                    - Submit a rating {user_id, movie_id, rating}
  GET  /api/recommendations/<user_id> - Full LA pipeline: cosine similarity + SVD
  GET  /api/similarity-matrix       - Full user-user cosine similarity matrix
  GET  /api/svd/<user_id>           - SVD decomposition matrices for a user
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import sqlite3
import numpy as np
import os

app = Flask(__name__)
CORS(app)

DB_PATH = os.path.join(os.path.dirname(__file__), "cinematrix.db")

# ---------------------------------------------------------------------------
# Database helpers
# ---------------------------------------------------------------------------

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Create tables and seed data if the DB doesn't exist."""
    conn = get_db()
    c = conn.cursor()

    c.executescript("""
        CREATE TABLE IF NOT EXISTS users (
            id   INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            avatar TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS movies (
            id     INTEGER PRIMARY KEY,
            title  TEXT NOT NULL,
            genre  TEXT NOT NULL,
            year   INTEGER NOT NULL,
            poster TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS ratings (
            user_id  INTEGER NOT NULL,
            movie_id INTEGER NOT NULL,
            rating   REAL    NOT NULL CHECK(rating >= 1 AND rating <= 5),
            PRIMARY KEY (user_id, movie_id),
            FOREIGN KEY (user_id)  REFERENCES users(id),
            FOREIGN KEY (movie_id) REFERENCES movies(id)
        );
    """)

    # --- Seed users ---
    users = [
        (1, "Alex",    "🎬"),
        (2, "Brianna", "🎥"),
        (3, "Carlos",  "🍿"),
        (4, "Diana",   "🎞️"),
        (5, "Ethan",   "📽️"),
    ]
    c.executemany(
        "INSERT OR IGNORE INTO users (id, name, avatar) VALUES (?, ?, ?)", users
    )

    # --- Seed movies ---
    movies = [
        (1,  "Inception",              "Sci-Fi",   2010, "🌀"),
        (2,  "The Dark Knight",        "Action",   2008, "🦇"),
        (3,  "Interstellar",           "Sci-Fi",   2014, "🪐"),
        (4,  "Parasite",               "Thriller", 2019, "🏠"),
        (5,  "Spirited Away",          "Animation",2001, "🐉"),
        (6,  "The Shawshank Redemption","Drama",   1994, "🔒"),
        (7,  "Pulp Fiction",           "Crime",    1994, "💼"),
        (8,  "The Matrix",             "Sci-Fi",   1999, "💊"),
        (9,  "Forrest Gump",           "Drama",    1994, "🍫"),
        (10, "The Silence of the Lambs","Thriller",1991, "🦋"),
        (11, "Schindler's List",       "Drama",    1993, "📜"),
        (12, "The Godfather",          "Crime",    1972, "🌹"),
        (13, "Whiplash",               "Drama",    2014, "🥁"),
        (14, "Mad Max: Fury Road",     "Action",   2015, "🏎️"),
        (15, "Everything Everywhere",  "Sci-Fi",   2022, "🥯"),
    ]
    c.executemany(
        "INSERT OR IGNORE INTO movies (id, title, genre, year, poster) VALUES (?,?,?,?,?)",
        movies,
    )

    # --- Seed ratings (5 users × sparse over 15 movies) ---
    # Rows = users 1-5, columns = movie_ids 1-15
    seed = [
        # Alex – sci-fi & action fan
        (1, 1, 5), (1, 2, 4), (1, 3, 5), (1, 8, 5), (1, 14, 3), (1, 15, 4), (1, 7, 3),
        # Brianna – drama & crime
        (2, 6, 5), (2, 9, 5), (2, 11, 5), (2, 12, 4), (2, 7, 4), (2, 4, 4), (2, 13, 3),
        # Carlos – diverse
        (3, 1, 4), (3, 5, 5), (3, 8, 4), (3, 3, 3), (3, 6, 4), (3, 12, 5), (3, 2, 3),
        # Diana – thriller & animation
        (4, 4, 5), (4, 5, 5), (4, 10, 5), (4, 7, 4), (4, 1, 3), (4, 13, 4), (4, 11, 4),
        # Ethan – action & sci-fi
        (5, 2, 5), (5, 3, 4), (5, 8, 5), (5, 14, 5), (5, 15, 5), (5, 1, 4), (5, 7, 3),
    ]
    c.executemany(
        "INSERT OR IGNORE INTO ratings (user_id, movie_id, rating) VALUES (?, ?, ?)", seed
    )

    conn.commit()
    conn.close()


# ---------------------------------------------------------------------------
# Linear Algebra helpers
# ---------------------------------------------------------------------------

def build_rating_matrix(conn):
    """Return R (n_users × n_movies), user_ids list, movie_ids list."""
    users   = [r["id"] for r in conn.execute("SELECT id FROM users ORDER BY id").fetchall()]
    movies  = [r["id"] for r in conn.execute("SELECT id FROM movies ORDER BY id").fetchall()]
    n_u, n_m = len(users), len(movies)

    uid_idx = {uid: i for i, uid in enumerate(users)}
    mid_idx = {mid: i for i, mid in enumerate(movies)}

    R = np.zeros((n_u, n_m))
    for row in conn.execute("SELECT user_id, movie_id, rating FROM ratings"):
        R[uid_idx[row["user_id"]], mid_idx[row["movie_id"]]] = row["rating"]

    return R, users, movies


def cosine_similarity_matrix(R: np.ndarray) -> np.ndarray:
    """
    Compute n_users × n_users cosine similarity matrix.
    S[i,j] = dot(R[i], R[j]) / (||R[i]|| * ||R[j]||)
    """
    norms = np.linalg.norm(R, axis=1, keepdims=True)
    norms[norms == 0] = 1e-10          # avoid division by zero
    R_norm = R / norms
    S = R_norm @ R_norm.T
    np.fill_diagonal(S, 1.0)
    return S


def svd_decomposition(R: np.ndarray, k: int = 3):
    """
    Full SVD: R = U Σ Vᵀ  then truncate to rank k.
    Returns U_k, sigma_k, Vt_k and variance explained per component.
    """
    U, sigma, Vt = np.linalg.svd(R, full_matrices=False)
    variance_explained = (sigma ** 2) / (np.sum(sigma ** 2) + 1e-10) * 100

    k = min(k, len(sigma))
    return (
        U[:, :k],
        sigma[:k],
        Vt[:k, :],
        variance_explained[:k].tolist(),
        sigma.tolist(),
    )


def predict_ratings(R: np.ndarray, S: np.ndarray, user_idx: int):
    """
    Weighted collaborative filter:
    R̂[u, m] = Σ_{v≠u} S[u,v] · R[v,m]  /  Σ_{v≠u} |S[u,v]|
    (only for items the target user has NOT rated)
    """
    weights = S[user_idx].copy()
    weights[user_idx] = 0.0           # exclude self

    weighted_sum = weights @ R         # shape: (n_movies,)
    weight_total = np.abs(weights).sum()

    if weight_total < 1e-10:
        return np.zeros(R.shape[1])
    return weighted_sum / weight_total


# ---------------------------------------------------------------------------
# API routes
# ---------------------------------------------------------------------------

@app.route("/api/users")
def get_users():
    conn = get_db()
    users = [dict(r) for r in conn.execute("SELECT * FROM users ORDER BY id")]
    conn.close()
    return jsonify(users)


@app.route("/api/movies")
def get_movies():
    genre = request.args.get("genre")
    conn = get_db()
    if genre and genre.lower() != "all":
        movies = [
            dict(r)
            for r in conn.execute(
                "SELECT * FROM movies WHERE genre = ? ORDER BY id", (genre,)
            )
        ]
    else:
        movies = [dict(r) for r in conn.execute("SELECT * FROM movies ORDER BY id")]
    conn.close()
    return jsonify(movies)


@app.route("/api/ratings/<int:user_id>")
def get_ratings(user_id):
    conn = get_db()
    ratings = {
        r["movie_id"]: r["rating"]
        for r in conn.execute(
            "SELECT movie_id, rating FROM ratings WHERE user_id = ?", (user_id,)
        )
    }
    conn.close()
    return jsonify(ratings)


@app.route("/api/rate", methods=["POST"])
def rate_movie():
    data = request.get_json()
    user_id  = int(data["user_id"])
    movie_id = int(data["movie_id"])
    rating   = float(data["rating"])

    if not (1 <= rating <= 5):
        return jsonify({"error": "Rating must be between 1 and 5"}), 400

    conn = get_db()
    conn.execute(
        "INSERT OR REPLACE INTO ratings (user_id, movie_id, rating) VALUES (?, ?, ?)",
        (user_id, movie_id, rating),
    )
    conn.commit()
    conn.close()
    return jsonify({"status": "ok", "user_id": user_id, "movie_id": movie_id, "rating": rating})


@app.route("/api/recommendations/<int:user_id>")
def get_recommendations(user_id):
    conn = get_db()
    R, user_ids, movie_ids = build_rating_matrix(conn)
    movies_meta = {
        r["id"]: dict(r) for r in conn.execute("SELECT * FROM movies")
    }
    users_meta = {
        r["id"]: dict(r) for r in conn.execute("SELECT * FROM users")
    }
    conn.close()

    if user_id not in user_ids:
        return jsonify({"error": "User not found"}), 404

    u_idx = user_ids.index(user_id)

    # Step 1 – Cosine Similarity Matrix
    S = cosine_similarity_matrix(R)

    # Step 2 – Find most similar neighbor (excluding self)
    sim_row = S[u_idx].copy()
    sim_row[u_idx] = -1
    best_neighbor_idx = int(np.argmax(sim_row))
    best_neighbor_id  = user_ids[best_neighbor_idx]
    best_similarity   = float(sim_row[best_neighbor_idx])

    # Step 3 – Predict unrated movies
    predicted = predict_ratings(R, S, u_idx)

    # Step 4 – Collect unrated movies for this user
    user_ratings = R[u_idx]
    recommendations = []
    for m_idx, mid in enumerate(movie_ids):
        if user_ratings[m_idx] == 0 and predicted[m_idx] > 0:
            meta = movies_meta.get(mid, {})
            # Dot product details for transparency
            dot_val   = float(R[u_idx] @ R[best_neighbor_idx])
            norm_u    = float(np.linalg.norm(R[u_idx]))
            norm_v    = float(np.linalg.norm(R[best_neighbor_idx]))
            cos_sim   = dot_val / (norm_u * norm_v + 1e-10)

            recommendations.append({
                "movie_id":        mid,
                "title":           meta.get("title"),
                "genre":           meta.get("genre"),
                "year":            meta.get("year"),
                "poster":          meta.get("poster"),
                "predicted_score": round(float(predicted[m_idx]), 3),
                "confidence":      round(min(float(predicted[m_idx]) / 5.0 * 100, 100), 1),
                "similar_user":    users_meta.get(best_neighbor_id, {}).get("name"),
                "similarity":      round(best_similarity, 4),
                "dot_product":     round(dot_val, 4),
                "norm_u":          round(norm_u, 4),
                "norm_v":          round(norm_v, 4),
                "cosine_sim":      round(cos_sim, 4),
            })

    recommendations.sort(key=lambda x: x["predicted_score"], reverse=True)
    return jsonify({
        "user_id":        user_id,
        "user_name":      users_meta.get(user_id, {}).get("name"),
        "recommendations": recommendations[:8],
        "best_neighbor":  {
            "id":         best_neighbor_id,
            "name":       users_meta.get(best_neighbor_id, {}).get("name"),
            "similarity": round(best_similarity, 4),
        },
    })


@app.route("/api/similarity-matrix")
def similarity_matrix_api():
    conn = get_db()
    R, user_ids, _ = build_rating_matrix(conn)
    users_meta = {r["id"]: dict(r) for r in conn.execute("SELECT * FROM users")}
    conn.close()

    S = cosine_similarity_matrix(R)
    return jsonify({
        "user_ids":   user_ids,
        "user_names": [users_meta[uid]["name"] for uid in user_ids],
        "matrix":     S.tolist(),
    })


@app.route("/api/svd/<int:user_id>")
def svd_api(user_id):
    conn = get_db()
    R, user_ids, movie_ids = build_rating_matrix(conn)
    movies_meta = {r["id"]: dict(r) for r in conn.execute("SELECT * FROM movies")}
    users_meta  = {r["id"]: dict(r) for r in conn.execute("SELECT * FROM users")}
    conn.close()

    U_k, sigma_k, Vt_k, var_exp, all_sigma = svd_decomposition(R, k=3)

    return jsonify({
        "user_ids":          user_ids,
        "movie_ids":         movie_ids,
        "user_names":        [users_meta[uid]["name"] for uid in user_ids],
        "movie_titles":      [movies_meta[mid]["title"] for mid in movie_ids],
        "U":                 U_k.tolist(),
        "sigma":             sigma_k.tolist(),
        "Vt":                Vt_k.tolist(),
        "variance_explained": var_exp,
        "all_sigma":         all_sigma,
    })


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    init_db()
    print("✅ CineMatrix backend running at http://localhost:5000")
    app.run(debug=True, port=5000)
