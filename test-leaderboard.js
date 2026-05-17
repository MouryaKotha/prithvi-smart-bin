const http = require('http');

function testLeaderboard() {
    console.log("Testing Leaderboard Endpoint...");
    http.get('http://localhost:5000/api/leaderboard', (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
            if (res.statusCode === 200) {
                const users = JSON.parse(data);
                console.log("✅ Success! Received leaderboard data:");
                console.table(users.map(u => ({ username: u.username, points: u.ecoPoints, scans: u.scans })));
            } else {
                console.error(`❌ Failed with status: ${res.statusCode}`);
                console.error(data);
            }
        });
    }).on('error', (err) => {
        console.error("❌ Connection error:", err.message);
    });
}

testLeaderboard();
