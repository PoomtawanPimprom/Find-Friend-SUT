const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/user');
const { jwtSecret, jwtExpiresInSeconds } = require('../config');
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

// Returns null when the user does not exist. A failed lookup is reported the same way.
const findUser = async (username) => {
    try {
        const { _id, userId, username: storedUsername, password } = await User.findOne({ username }).select('+password');
        return { _id, userId, username: storedUsername, password };
    } catch (error) {
        return null;
    }
};

router.post('/', routeHandler(async (req, res) => {
    const { username, password } = req.body;

    const user = await findUser(username);
    if (!user || !user.username) {
        return res.status(404).json({ message: "ไม่พบข้อมูลผู้ใช้งาน" });
    }

    const { password: passwordHash, ...publicUser } = user;
    const state = await isPasswordCorrect(password, passwordHash);
    if (!state) {
        return res.status(200).json({ state });
    }

    const token = jwt.sign(publicUser, jwtSecret, { expiresIn: jwtExpiresInSeconds });
    return res.status(200).json({ result: publicUser, token, state });
}, errorMessage(500)));

module.exports = router;
