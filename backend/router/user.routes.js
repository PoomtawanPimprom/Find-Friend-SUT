const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/user");
const Friend = require("../models/friend");
const authorization = require("../middleware/authentication");
const { isCurrentUser, sendForbidden, requireSelf } = require("../middleware/ownership");
const { routeHandler, errorObject, errorMessage, errorDetail } = require("../utils/routeHandler");
const isImage = require("../utils/isImage");

const router = express.Router();
router.use(authorization);
const { ObjectId } = mongoose.Types;
const DUPLICATE_KEY = 11000; // Error code of MongoDB

// Users see all of their own profile, but not each other's email address
const findProfile = (req, id) =>
    User.findById(id).select(isCurrentUser(req, id) ? '' : User.PRIVATE_FIELDS).exec();

// The same ObjectId can be written in several ways, e.g. in upper case
const isSameId = (a, b) =>
    ObjectId.isValid(String(a)) && new ObjectId(String(a)).equals(String(b));

// GET all users. Without their pictures, which are by far the largest part: GET /user/image/:id has them.
router.get('/', routeHandler(async (req, res) => {
    const users = await User.find().select(`${User.PRIVATE_FIELDS} -image`).lean();
    return res.json(users);
}, errorObject(500)));

// GET user by ObjectId (validates the id format)
router.get("/userData/:id", routeHandler(async (req, res) => {
    const _id = req.params.id;
    if (!ObjectId.isValid(_id)) {
        return res.status(400).json({ message: "Invalid ID format" });
    }
    const user = await findProfile(req, _id);
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }
    return res.status(200).json(user);
}, errorDetail(500, "Server error")));

// GET picture of a user. Browsers keep it, and only ask whether it has changed.
router.get("/image/:id", routeHandler(async (req, res) => {
    const user = await User.findById(req.params.id).select('image').lean();
    if (!user) {
        return res.status(404).json({ message: "User not found" });
    }
    res.set('Cache-Control', 'private, no-cache');
    return res.status(200).json({ image: user.image });
}, errorDetail(400, "Invalid ID")));

// PUT updateUser (own profile only)
router.put('/:object_userId', requireSelf('object_userId'), routeHandler(async (req, res) => {
    const _id = req.params.object_userId;
    const { user } = req.body;
    if (!ObjectId.isValid(_id)) {
        return res.status(400).send('Invalid ID');
    }
    if (!user || !isImage(user.image)) {
        return res.status(400).json({ message: 'Invalid profile' });
    }
    const updatedUser = await User.findByIdAndUpdate(
        _id,
        {
            name: user.name,
            email: user.email,
            institute: user.institute,
            major: user.major,
            age: user.age,
            interest: user.interest,
            facebook: user.facebook,
            instagram: user.instagram,
            tiktok: user.tiktok,
            image: user.image,
            updateAt: Date.now()
        },
        { new: true }
    );
    return res.status(201).json(updatedUser);
}, (err, res) => err.code === DUPLICATE_KEY
    ? res.status(409).json({ message: 'อีเมลนี้มีคนใช้แล้ว' })
    : errorMessage(400)(err, res)));

// POST เพิ่มเพื่อน (userId1 คือผู้รับคำขอ, userId2 คือผู้ส่งคำขอ)
router.post('/addFriend', routeHandler(async (req, res) => {
    const { userId1, userId2 } = req.body;

    // ตรวจสอบว่า User IDs ถูกส่งมาครบ
    if (!userId1 || !userId2) {
        return res.status(400).json({ message: 'User IDs are required' });
    }

    // ส่งคำขอได้ในนามของตัวเองเท่านั้น
    if (!isCurrentUser(req, userId2)) {
        return sendForbidden(res);
    }

    // ตรวจสอบว่า userId1 และ userId2 เป็นผู้ใช้คนเดียวกันหรือไม่
    if (isSameId(userId1, req.user._id)) {
        return res.status(400).json({ message: 'Cannot add yourself as a friend' });
    }

    // ตรวจสอบว่าผู้ใช้ทั้งสองคนมีอยู่ในฐานข้อมูล
    const user1 = await User.findById(userId1);
    const user2 = await User.findById(userId2);
    if (!user1 || !user2) {
        return res.status(404).json({ message: 'User not found' });
    }

    // ตรวจสอบว่าคำขอเพื่อนมีอยู่แล้วหรือไม่
    const existingFriend = await Friend.findOne(Friend.betweenUsers(userId1, userId2));
    if (existingFriend) {
        return res.status(400).json({ message: 'Friend request already exists' });
    }

    // สร้างคำขอเพื่อนใหม่
    const newFriend = new Friend({
        userId1,
        userId2,
        status: 'pending',
        createAt: new Date()
    });
    await newFriend.save();
    return res.status(201).json(newFriend);
}, errorObject(500)));

// ดึง User By ObjectId
router.get('/friend/:id', routeHandler(async (req, res) => {
    const user = await findProfile(req, req.params.id);
    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }
    return res.status(200).json(user);
}, errorDetail(500, 'Server error')));

module.exports = router;
