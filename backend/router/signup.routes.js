const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/user');
const { routeHandler } = require('../utils/routeHandler');
const nextSequentialId = require('../utils/nextSequentialId');

const router = express.Router();

const SALT_ROUNDS = 10;
const SAVE_ATTEMPTS = 5;
const DUPLICATE_KEY = 11000; // Error code of MongoDB
const DEFAULT_PROFILE_IMAGE = "https://img5.pic.in.th/file/secure-sv1/360_F_64676383_LdbmhiNM6Ypzb3FM4PPuFP9rHe7ri8Ju.jpg";

// Why the details cannot be used (null when they can)
const getInvalidMessage = ({ username, email, password }) => {
    if (typeof username !== 'string' || !username.trim() || username.length > 30) return 'ชื่อผู้ใช้ยาวได้ 1 ถึง 30 ตัวอักษร';
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+$/.test(email)) return 'ใส่อีเมลแบบ name@example.com';
    // bcrypt ignores everything after 72 bytes, and a Thai letter takes 3
    if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
        return 'รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร และไม่เกิน 72 ตัวอักษร (ภาษาไทยไม่เกิน 24)';
    }
    return null;
};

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
    const invalidMessage = getInvalidMessage(req.body);
    if (invalidMessage) {
        return res.status(400).json({ state: false, message: invalidMessage });
    }

    const existingUser = await User.findOne({ $or: [{ username }, { email }] });
    const duplicateMessage = existingUser && getDuplicateMessage(existingUser, username, email);
    if (duplicateMessage) {
        return res.status(400).json({ state: false, message: duplicateMessage });
    }

    const details = {
        password: await hashPassword(password),
        name: username,
        username,
        email,
        image: DEFAULT_PROFILE_IMAGE,
    };
    for (let attempt = 1; ; attempt++) {
        try {
            await new User({ ...details, userId: await getNextUserId() }).save();
            return res.status(200).json({ state: true, message: "sign up successful" });
        } catch (err) {
            // Someone else signed up at the same moment and got the same userId
            if (err.code === DUPLICATE_KEY && err.keyPattern?.userId) {
                if (attempt < SAVE_ATTEMPTS) continue;
                return res.status(503).json({ state: false, message: 'มีคนสมัครพร้อมกันหลายคน ลองกดสมัครอีกครั้ง' });
            }
            const message = err.code === DUPLICATE_KEY ? 'ชื่อผู้ใช้หรืออีเมลถูกใช้งานแล้ว' : err.message;
            return res.status(400).json({ state: false, message });
        }
    }
}, (err, res) => res.status(500).json({ state: false, message: err.message })));

module.exports = router;
