const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/user');
const { routeHandler } = require('../utils/routeHandler');
const nextSequentialId = require('../utils/nextSequentialId');

const router = express.Router();

const SALT_ROUNDS = 10;
const DEFAULT_PROFILE_IMAGE = "https://img5.pic.in.th/file/secure-sv1/360_F_64676383_LdbmhiNM6Ypzb3FM4PPuFP9rHe7ri8Ju.jpg";

// Tells which of the submitted credentials is already taken (null when none matches exactly)
const getDuplicateMessage = (existingUser, username, email) => {
    const sameUsername = existingUser.username === username;
    const sameEmail = existingUser.email === email;
    if (sameUsername && sameEmail) return 'ชื่อผู้ใช้และอีเมลถูกใช้งานแล้ว';
    if (sameUsername) return 'ชื่อผู้ใช้ถูกใช้งานแล้ว';
    if (sameEmail) return 'อีเมลถูกใช้งานแล้ว';
    return null;
};

const hashPassword = async (plaintext) => bcrypt.hash(plaintext, await bcrypt.genSalt(SALT_ROUNDS));

const getNextUserId = async () => {
    try {
        return await nextSequentialId(User, 'userId');
    } catch (err) {
        // Not a number, so saving the user fails validation and signup answers 400
        return { message: err.message };
    }
};

router.post('/', routeHandler(async (req, res) => {
    const { username, email, password } = req.body;

    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    const duplicateMessage = existingUser && getDuplicateMessage(existingUser, username, email);
    if (duplicateMessage) {
        return res.status(400).json({ state: false, message: duplicateMessage });
    }

    const user = new User({
        password: await hashPassword(password),
        userId: await getNextUserId(),
        name: username,
        username,
        email,
        image: DEFAULT_PROFILE_IMAGE,
    });

    try {
        await user.save();
    } catch (err) {
        return res.status(400).json({ state: false, message: err.message });
    }
    return res.status(200).json({ state: true, message: "sign up successful" });
}, (err, res) => res.status(500).json({ state: false, message: err.message })));

module.exports = router;
