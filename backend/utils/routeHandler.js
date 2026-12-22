/**
 * Wraps an async route handler so that anything it throws is answered by `onError`.
 * The API is not uniform about error bodies, so each route picks the responder it needs.
 */
const routeHandler = (handler, onError) => async (req, res) => {
    try {
        return await handler(req, res);
    } catch (err) {
        return onError(err, res);
    }
};

// Body: the raw error object
const errorObject = (status) => (err, res) => res.status(status).json(err);

// Body: the error message as a plain JSON string
const errorMessage = (status) => (err, res) => res.status(status).json(err.message);

// Body: { message, error }
const errorDetail = (status, message) => (err, res) =>
    res.status(status).json({ message, error: err.message });

module.exports = { routeHandler, errorObject, errorMessage, errorDetail };
