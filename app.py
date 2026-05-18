
from flask import Flask, jsonify, render_template, request, send_file
import oracledb
from reportlab.pdfgen import canvas

oracledb.init_oracle_client(
    lib_dir=r"C:\oracle\instantclient_23_0"
)

app = Flask(__name__)

conn = oracledb.connect(
    user="sports_project",
    password="sports_project",
    dsn="localhost/XE"
)

@app.route("/")
def role():
    return render_template("role.html")

@app.route("/login")
def login():
    return render_template("login.html")

@app.route("/dashboard")
def dashboard():
    return render_template("index.html")

@app.route("/viewer")
def viewer():
    return render_template("viewer.html")

@app.route("/coach")
def coach():
    return render_template("coach.html")


@app.route("/dashboard_stats")
def dashboard_stats():
    cur = conn.cursor()

    cur.execute("SELECT COUNT(*) FROM teams")
    teams = cur.fetchone()[0]

    cur.execute("SELECT COUNT(*) FROM players")
    players = cur.fetchone()[0]

    cur.execute("SELECT COUNT(*) FROM matches")
    matches = cur.fetchone()[0]

    cur.execute("SELECT NVL(MAX(rating),0) FROM player_performance")
    best_rating = cur.fetchone()[0]

    return jsonify({
        "teams": teams,
        "players": players,
        "matches": matches,
        "best_rating": float(best_rating)
    })


@app.route("/players", methods=["GET"])
def players():
    cur = conn.cursor()

    cur.execute("""
        SELECT p.player_name,
               t.team_name,
               pp.runs_goals,
               pp.assists,
               pp.stamina,
               pp.rating
        FROM players p
        JOIN teams t ON p.team_id = t.team_id
        JOIN player_performance pp ON p.player_id = pp.player_id
        ORDER BY pp.rating DESC
    """)

    data = []

    for row in cur:
        data.append({
            "player": row[0],
            "team": row[1],
            "goals": row[2],
            "assists": row[3],
            "stamina": row[4],
            "rating": float(row[5])
        })

    return jsonify(data)


@app.route("/team_rankings")
def team_rankings():
    cur = conn.cursor()

    cur.execute("""
        SELECT t.team_name,
               COUNT(m.match_id) AS matches_played,
               SUM(CASE WHEN m.winner_team_id = t.team_id THEN 1 ELSE 0 END) AS wins
        FROM teams t
        LEFT JOIN matches m
        ON t.team_id = m.team1_id OR t.team_id = m.team2_id
        GROUP BY t.team_name
        ORDER BY wins DESC
    """)

    data = []
    rank = 1

    for row in cur:
        matches_played = row[1]
        wins = row[2]
        losses = matches_played - wins
        points = wins * 3

        data.append({
            "rank": rank,
            "team": row[0],
            "matches": matches_played,
            "wins": wins,
            "losses": losses,
            "points": points
        })

        rank += 1

    return jsonify(data)


@app.route("/matches_data")
def matches_data():
    cur = conn.cursor()

    cur.execute("""
        SELECT m.match_id,
               TO_CHAR(m.match_date, 'DD-MON-YYYY'),
               m.venue,
               t1.team_name,
               t2.team_name,
               NVL(t3.team_name, 'Not Decided')
        FROM matches m
        JOIN teams t1 ON m.team1_id = t1.team_id
        JOIN teams t2 ON m.team2_id = t2.team_id
        LEFT JOIN teams t3 ON m.winner_team_id = t3.team_id
        ORDER BY m.match_date
    """)

    data = []

    for row in cur:
        data.append({
            "match_id": row[0],
            "date": row[1],
            "venue": row[2],
            "team1": row[3],
            "team2": row[4],
            "winner": row[5]
        })

    return jsonify(data)


@app.route("/search_player/<name>", methods=["GET"])
def search_player(name):
    cur = conn.cursor()

    cur.execute("""
        SELECT p.player_name,
               t.team_name,
               pp.rating
        FROM players p
        JOIN teams t ON p.team_id = t.team_id
        JOIN player_performance pp ON p.player_id = pp.player_id
        WHERE LOWER(p.player_name) LIKE LOWER(:1)
    """, ("%" + name + "%",))

    data = []

    for row in cur:
        data.append({
            "player": row[0],
            "team": row[1],
            "rating": float(row[2])
        })

    return jsonify(data)


@app.route("/add_player", methods=["POST"])
def add_player():
    data = request.get_json()
    cur = conn.cursor()

    cur.execute("""
        INSERT INTO players(player_id, player_name, age, position, team_id)
        VALUES(:1, :2, :3, :4, :5)
    """, (
        data["player_id"],
        data["player_name"],
        data["age"],
        data["position"],
        data["team_id"]
    ))

    conn.commit()

    return jsonify({"message": "Player Added Successfully"})


@app.route("/delete_player/<int:player_id>", methods=["DELETE"])
def delete_player(player_id):
    cur = conn.cursor()

    cur.execute("DELETE FROM player_performance WHERE player_id = :1", (player_id,))
    cur.execute("DELETE FROM injuries WHERE player_id = :1", (player_id,))
    cur.execute("DELETE FROM players WHERE player_id = :1", (player_id,))

    conn.commit()

    return jsonify({"message": "Player Deleted Successfully"})


@app.route("/update_player", methods=["PUT"])
def update_player():
    data = request.get_json()
    cur = conn.cursor()

    cur.execute("""
        UPDATE players
        SET player_name = :1,
            age = :2,
            position = :3,
            team_id = :4
        WHERE player_id = :5
    """, (
        data["player_name"],
        data["age"],
        data["position"],
        data["team_id"],
        data["player_id"]
    ))

    conn.commit()

    return jsonify({"message": "Player Updated Successfully"})


@app.route("/download_report")
def download_report():
    file_name = "player_report.pdf"
    c = canvas.Canvas(file_name)

    c.setFont("Helvetica-Bold", 18)
    c.drawString(130, 800, "Sports Player Performance Report")

    c.setFont("Helvetica", 12)

    cur = conn.cursor()

    cur.execute("""
        SELECT p.player_name,
               t.team_name,
               pp.rating
        FROM players p
        JOIN teams t ON p.team_id = t.team_id
        JOIN player_performance pp ON p.player_id = pp.player_id
        ORDER BY pp.rating DESC
    """)

    y = 750

    for row in cur:
        c.drawString(80, y, f"Player: {row[0]} | Team: {row[1]} | Rating: {row[2]}")
        y -= 30

    c.save()

    return send_file(file_name, as_attachment=True)


if __name__ == "__main__":
    app.run(debug=True)