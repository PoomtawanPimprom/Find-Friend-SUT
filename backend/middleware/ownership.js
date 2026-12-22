/** Whether `userId` is the user the request's token was issued to. Use after `authorization`. */
const isCurrentUser = (req, userId) => String(userId) === String(req.user._id);

const sendForbidden = (res) => res.status(403).json({
    status: 403,
    message: "Forbidden"
});

/** Only lets the request through when the route parameter `param` is the current user's ObjectId. */
const requireSelf = (param) => (req, res, next) =>
    isCurrentUser(req, req.params[param]) ? next() : sendForbidden(res);

module.exports = { isCurrentUser, sendForbidden, requireSelf };
