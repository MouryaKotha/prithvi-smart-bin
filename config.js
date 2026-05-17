// Centralized configuration for Prithvi Platform
const config = {
    // Dynamically detect API URL: Use localhost for local dev, or current origin for production
    API_BASE_URL: (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.protocol === 'file:' || window.location.origin === 'null')
        ? 'http://localhost:5000'
        : window.location.origin
};

// Make it globally accessible
window.API_BASE_URL = config.API_BASE_URL;

