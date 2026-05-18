document.addEventListener("DOMContentLoaded", async function () {

    await loadStats();
    await loadPlayers();
    await loadRankings();
    await loadMatches();

});

async function loadStats() {

    let response =
        await fetch("/dashboard_stats");

    let data =
        await response.json();

    document.getElementById(
        "totalTeams"
    ).innerHTML = data.teams;

    document.getElementById(
        "totalPlayers"
    ).innerHTML = data.players;

    document.getElementById(
        "totalMatches"
    ).innerHTML = data.matches;

    document.getElementById(
        "bestRating"
    ).innerHTML = data.best_rating;
}

async function loadPlayers() {

    let response =
        await fetch("/players");

    let data =
        await response.json();

    let tableBody =
        document.getElementById(
            "playerTableBody"
        );

    if (tableBody) {

        tableBody.innerHTML = "";

        data.forEach(player => {

            tableBody.innerHTML += `
                <tr>
                    <td>${player.player}</td>
                    <td>${player.team}</td>
                    <td>${player.goals}</td>
                    <td>${player.assists}</td>
                    <td>${player.stamina}</td>
                    <td>${player.rating}</td>
                </tr>
            `;

        });

    }

    createCharts(data);

}

async function loadRankings() {

    let response =
        await fetch("/team_rankings");

    let data =
        await response.json();

    let rankingBody =
        document.getElementById(
            "rankingBody"
        );

    if (rankingBody) {

        rankingBody.innerHTML = "";

        data.forEach(team => {

            rankingBody.innerHTML += `
                <tr>
                    <td>${team.rank}</td>
                    <td>${team.team}</td>
                    <td>${team.matches}</td>
                    <td>${team.wins}</td>
                    <td>${team.losses}</td>
                    <td>${team.points}</td>
                </tr>
            `;

        });

    }

}

async function loadMatches() {

    let response =
        await fetch("/matches_data");

    let data =
        await response.json();

    let matchesBox =
        document.getElementById(
            "matchesBox"
        );

    if (matchesBox) {

        matchesBox.innerHTML = "";

        data.forEach(match => {

            matchesBox.innerHTML += `
                <div class="match-card">
                    <h3>${match.team1} vs ${match.team2}</h3>
                    <p>Date: ${match.date}</p>
                    <p>Venue: ${match.venue}</p>
                    <p>Winner: ${match.winner}</p>
                </div>
            `;

        });

    }

}

function createCharts(data) {

    let names =
        data.map(p => p.player);

    let ratings =
        data.map(p => p.rating);

    let ratingCanvas =
        document.getElementById(
            "ratingChart"
        );

    if (ratingCanvas) {

        new Chart(ratingCanvas, {

            type: "bar",

            data: {

                labels: names,

                datasets: [{

                    label: "Player Ratings",

                    data: ratings,

                    backgroundColor: [
                        "#e67e22",
                        "#3498db",
                        "#2ecc71",
                        "#9b59b6",
                        "#f1c40f",
                        "#1abc9c"
                    ]

                }]

            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                scales: {

                    y: {

                        beginAtZero: true,
                        max: 10

                    }

                }

            }

        });

    }

    let pieCanvas =
        document.getElementById(
            "teamPieChart"
        );

    if (pieCanvas) {

        let teamWins = {};

        data.forEach(player => {

            if (!teamWins[player.team]) {

                teamWins[player.team] = 0;

            }

            teamWins[player.team] += player.rating;

        });

        new Chart(pieCanvas, {

            type: "pie",

            data: {

                labels: Object.keys(teamWins),

                datasets: [{

                    data: Object.values(teamWins),

                    backgroundColor: [
                        "#e67e22",
                        "#3498db",
                        "#2ecc71",
                        "#9b59b6"
                    ]

                }]

            },

            options: {

                responsive: true,
                maintainAspectRatio: false

            }

        });

    }

    let lineCanvas =
        document.getElementById(
            "growthLineChart"
        );

    if (lineCanvas) {

        new Chart(lineCanvas, {

            type: "line",

            data: {

                labels: names,

                datasets: [{

                    label: "Player Rating Trend",

                    data: ratings,

                    borderColor: "#e67e22",

                    backgroundColor:
                        "rgba(230,126,34,0.2)",

                    borderWidth: 3,

                    fill: true,

                    tension: 0.4

                }]

            },

            options: {

                responsive: true,

                maintainAspectRatio: false,

                scales: {

                    y: {

                        beginAtZero: true,
                        max: 10

                    }

                }

            }

        });

    }

}

async function searchPlayer() {

    let name =
        document.getElementById(
            "searchInput"
        ).value;

    let response =
        await fetch(
            "/search_player/" + name
        );

    let data =
        await response.json();

    let resultBox =
        document.getElementById(
            "result"
        );

    if (data.length > 0) {

        resultBox.innerHTML = "";

        data.forEach(player => {

            resultBox.innerHTML +=

                "✅ " +

                player.player +

                " | Team: " +

                player.team +

                " | Rating: " +

                player.rating +

                "<br>";

        });

    }

    else {

        resultBox.innerHTML =
            "❌ Player not found in Oracle Database";

    }

}

function toggleTheme() {

    document.body.classList.toggle(
        "light-mode"
    );

}

function saveCoachNote() {

    let note =
        document.getElementById(
            "coachNote"
        );

    if (!note) return;

    if (note.value.trim() === "") {

        document.getElementById(
            "coachResult"
        ).innerHTML =
            "❌ Please enter a note";

    }

    else {

        document.getElementById(
            "coachResult"
        ).innerHTML =
            "✅ Coach note saved successfully";

    }

}

async function refreshDashboard() {

    await loadStats();
    await loadPlayers();
    await loadRankings();
    await loadMatches();

}

async function addPlayer() {

    let data = {

        player_id:
            document.getElementById(
                "playerId"
            ).value,

        player_name:
            document.getElementById(
                "playerName"
            ).value,

        age:
            document.getElementById(
                "playerAge"
            ).value,

        position:
            document.getElementById(
                "playerPosition"
            ).value,

        team_id:
            document.getElementById(
                "teamId"
            ).value

    };

    let response =
        await fetch("/add_player", {

            method: "POST",

            headers: {

                "Content-Type":
                    "application/json"

            },

            body: JSON.stringify(data)

        });

    let result =
        await response.json();

    alert(result.message);

    await refreshDashboard();

}

async function deletePlayer() {

    let playerId =
        document.getElementById(
            "deletePlayerId"
        ).value;

    let response =
        await fetch(
            "/delete_player/" + playerId,
            {
                method: "DELETE"
            }
        );

    let result =
        await response.json();

    alert(result.message);

    await refreshDashboard();

}

async function updatePlayer() {

    let data = {

        player_id:
            document.getElementById(
                "playerId"
            ).value,

        player_name:
            document.getElementById(
                "playerName"
            ).value,

        age:
            document.getElementById(
                "playerAge"
            ).value,

        position:
            document.getElementById(
                "playerPosition"
            ).value,

        team_id:
            document.getElementById(
                "teamId"
            ).value

    };

    let response =
        await fetch("/update_player", {

            method: "PUT",

            headers: {

                "Content-Type":
                    "application/json"

            },

            body: JSON.stringify(data)

        });

    let result =
        await response.json();

    alert(result.message);

    await refreshDashboard();

}