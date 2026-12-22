// Start with: node ./sever.js
const mongoose = require('mongoose');
const { port, databaseUrl } = require('./config');
const app = require('./app');

mongoose.connect(databaseUrl, { autoIndex: true })
    .then(() => {
        console.log('Connected to MongoDB...');
        app.listen(port, () => {
            console.log(`Server is running on port ${port}`);
        });
    })
    .catch(err => {
        console.error('Cannot connect to MongoDB:', err.message);
        process.exit(1);
    });

// Gracefully close the MongoDB connection when the server stops
process.on('SIGINT', async () => {
    try {
        await mongoose.connection.close();
        console.log('MongoDB connection closed.');
        process.exit(0);
    } catch (err) {
        console.error('Error closing MongoDB connection:', err);
        process.exit(1);
    }
});
