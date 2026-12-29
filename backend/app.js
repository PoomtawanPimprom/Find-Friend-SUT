const express = require('express');
const compression = require('compression');
const cors = require('cors');
const mongoose = require('mongoose');
const morgan = require('morgan');
const { corsOrigin, bodyLimit } = require('./config');

// Values from a request cannot act as query operators, such as { "$ne": "" }.
// Filters of our own that need an operator are wrapped in mongoose.trusted().
mongoose.set('sanitizeFilter', true);

const app = express();

app.use(cors({
    origin: corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Option'],
}));
app.use(compression());
app.use(morgan('dev'));
app.use(express.json({ limit: bodyLimit }));
app.use(express.urlencoded({ limit: bodyLimit, extended: true }));

app.use("/signin", require("./router/signin.routes"));
app.use("/signup", require("./router/signup.routes"));
app.use("/comment", require("./router/comment.routes"));
app.use("/event", require("./router/event.routes"));
app.use("/participant", require("./router/participant.routes"));
app.use("/friend", require("./router/friend.routes"));
app.use("/user", require("./router/user.routes"));

// Error Handling Middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    // Such as 413 for a body that is too large
    res.status(err.status || 500).send('Something went wrong!');
});

module.exports = app;
