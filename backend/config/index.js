require("dotenv").config({ quiet: true });

module.exports = {
    port: process.env.PORT || 3000,
    corsOrigin: process.env.CORS_ORIGIN || "http://localhost:4200",
    databaseUrl: process.env.DATABASE_URL,
    jwtSecret: process.env.KEY,
    jwtExpiresInSeconds: 60 * 60 * 3, // 3 hours
    bodyLimit: "50mb", // images are sent as base64 inside the JSON body
};
