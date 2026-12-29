// Dev proxy: /api -> orchestrator. Override with API_URL (default http://localhost:8080).
module.exports = {
  '/api': { target: process.env.API_URL || 'http://localhost:8080', secure: false },
};
