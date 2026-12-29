const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/user');
const { jwtSecret, jwtExpiresInSeconds } = require('../config');
const signinLimit = require('../middleware/signinLimit');
const { routeHandler, errorMessage } = require('../utils/routeHandler');

const router = express.Router();

const isPasswordCorrect = async (plaintext, hash) => {
    try {
        return await bcrypt.compare(plaintext, hash);
    } catch (error) {
        console.error("Error in bcrypt compare:", error);
        throw new Error("Error bcrypt compare");
    }
};

// Returns null when the user does not exist
const findUser = async (username) => {
    const user = await User.findOne({ username }).select('+password');
    return user && { _id: user._id, userId: user.userId, username: user.username, password: user.password };
};

const checkPassword = async (username, password) => {
    const user = await findUser(username);
    if (!user || !user.username) return { user: null, state: false };
    return { user, state: await isPasswordCorrect(password, user.password) };
};

router.post('/', signinLimit, routeHandler(async (req, res) => {
    const { username, password } = req.body;

    const { user, state } = await checkPassword(username, password).catch(error => {
        req.signinAttempt.ignore();
        throw error;
    });
    if (!user) {
        req.signinAttempt.ignore();
        return res.status(404).json({ message: "ไม่พบข้อมูลผู้ใช้งาน" });
    }

    if (!state) {
        return res.status(200).json({ state });
    }

    req.signinAttempt.succeeded();
    const { password: passwordHash, ...publicUser } = user;
    const token = jwt.sign(publicUser, jwtSecret, { expiresIn: jwtExpiresInSeconds });
    return res.status(200).json({ result: publicUser, token, state });
}, errorMessage(500)));

module.exports = router;
