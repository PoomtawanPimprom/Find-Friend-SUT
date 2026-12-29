const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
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

// Returns null when the user does not exist, or when the username is not even text
const findUser = async (username) => {
    try {
        const user = await User.findOne({ username }).select('+password');
        return user && { _id: user._id, userId: user.userId, username: user.username, password: user.password };
    } catch (error) {
        if (error instanceof mongoose.Error.CastError) return null;
        throw error;
    }
};

router.post('/', signinLimit, routeHandler(async (req, res) => {
    const { username, password } = req.body;

    const user = await findUser(username);
    if (!user || !user.username) {
        return res.status(404).json({ message: "ไม่พบข้อมูลผู้ใช้งาน" });
    }

    const { password: passwordHash, ...publicUser } = user;
    const state = await isPasswordCorrect(password, passwordHash);
    if (!state) {
        req.signinFailed();
        return res.status(200).json({ state });
    }

    req.signinSucceeded();
    const token = jwt.sign(publicUser, jwtSecret, { expiresIn: jwtExpiresInSeconds });
    return res.status(200).json({ result: publicUser, token, state });
}, errorMessage(500)));

module.exports = router;
