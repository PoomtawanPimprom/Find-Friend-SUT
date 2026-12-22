const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');

const sendUnauthorized = (res) => res.status(401).json({
    status: 401,
    message: "Unauthorized"
});

const authorization = (req, res, next) => {
    // ดึง Token จาก Header และแยก Bearer ออก
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // ใช้ Bearer <token>

    if (token === undefined) {
        return sendUnauthorized(res);
    }

    jwt.verify(token, jwtSecret, (err, decoded) => {
        if (err) {
            return sendUnauthorized(res);
        }
        req.user = decoded;
        next();
    });
};

module.exports = authorization;
