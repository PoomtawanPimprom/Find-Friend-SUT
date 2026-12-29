const express = require("express");
const Friend = require("../models/friend");
const User = require("../models/user");
const authorization = require("../middleware/authentication");
const { isCurrentUser, sendForbidden, requireSelf } = require("../middleware/ownership");
const { routeHandler, errorObject, errorDetail } = require("../utils/routeHandler");

const router = express.Router();
router.use(authorization);

const FRIEND_FIELDS = 'name institute';

// ดึงรายการเพื่อนพร้อมข้อมูลย่อของผู้ใช้ทั้งสองฝั่ง
const findFriendsWithUsers = (filter) => Friend.find(filter)
    .populate('userId1', FRIEND_FIELDS)
    .populate('userId2', FRIEND_FIELDS)
    .lean()
    .exec();

// ส่งรายการเพื่อนกลับ หรือ 404 ถ้าไม่มีข้อมูล
const sendFriendsOr404 = (res, friends, notFoundMessage) => {
    if (!friends || friends.length === 0) {
        return res.status(404).json({ message: notFoundMessage });
    }
    return res.json(friends);
};

// GET GetFriendByFriendId
router.get("/:friendId", routeHandler(async (req, res) => {
    const friend = await Friend.findOne({ friendId: req.params.friendId })
        .populate('userId1', User.PRIVATE_FIELDS)
        .populate('userId2', User.PRIVATE_FIELDS)
        .exec();
    if (!friend) {
        return res.status(404).json({ message: "Friend not found" });
    }
    return res.json(friend);
}, errorObject(500)));

// GET GetUserId1 (ส่งคืนเฉพาะข้อมูลของ userId1)
router.get("/imfor/:userId1", requireSelf("userId1"), routeHandler(async (req, res) => {
    const friend = await Friend.findOne({ userId1: req.params.userId1 })
        .populate('userId1')
        .exec();
    if (!friend) {
        return res.status(404).json({ message: 'User not found' });
    }
    return res.json(friend.userId1);
}, errorDetail(500, 'Error fetching userId1')));

// GET GetFriends with status == accepted (userId อาจเป็น userId1 หรือ userId2)
router.get("/accepted/:userId", requireSelf("userId"), routeHandler(async (req, res) => {
    const { userId } = req.params;
    const friends = await findFriendsWithUsers({
        $or: [
            { userId1: userId, status: 'accepted' },
            { userId2: userId, status: 'accepted' }
        ]
    });
    return sendFriendsOr404(res, friends, "No accepted friends found");
}, errorDetail(500, 'Error fetching accepted friends')));

// GET GetFriends with status == pending (เฉพาะคำขอที่ส่งถึง userId1)
router.get("/pending/:userId1", requireSelf("userId1"), routeHandler(async (req, res) => {
    const friends = await findFriendsWithUsers({ userId1: req.params.userId1, status: 'pending' });
    return sendFriendsOr404(res, friends, "No pending friends found");
}, errorDetail(500, 'Error fetching pending friends')));

// GET คำขอที่ userId2 ส่งไปและยังไม่ได้รับคำตอบ
router.get("/sent/:userId2", requireSelf("userId2"), routeHandler(async (req, res) => {
    const friends = await findFriendsWithUsers({ userId2: req.params.userId2, status: 'pending' });
    return res.json(friends);
}, errorDetail(500, 'Error fetching sent friend requests')));

// GET GetAllFriendsByUserId (ไม่สนสถานะ)
router.get("/all/:userId1", requireSelf("userId1"), routeHandler(async (req, res) => {
    const friends = await Friend.find({ userId1: req.params.userId1 })
        .populate('userId2', User.PRIVATE_FIELDS)
        .exec();
    return sendFriendsOr404(res, friends, "No friends found");
}, errorDetail(500, 'Error fetching friends')));

// PUT UpdateFriendStatus (เฉพาะผู้รับคำขอ คือ userId1)
router.put("/updateFriendAccepted", routeHandler(async (req, res) => {
    const { userId1, userId2 } = req.body;
    if (!isCurrentUser(req, userId1)) {
        return sendForbidden(res);
    }
    const updatedFriend = await Friend.findOneAndUpdate(
        { userId1, userId2 },
        { status: 'accepted' },
        { new: true }
    ).exec();
    if (!updatedFriend) {
        return res.status(404).json({ message: "Friend not found" });
    }
    return res.json(updatedFriend);
}, errorDetail(500, 'Error updating friend status')));

// DELETE Friend by userId1 and userId2 (รองรับการสลับ userId1 และ userId2)
// ?status=pending ลบเฉพาะเมื่อยังเป็นคำขอ เพื่อไม่ให้การยกเลิกคำขอไปลบเพื่อนที่เพิ่งกดรับ
router.delete("/deleteFriend/:userId1/:userId2", routeHandler(async (req, res) => {
    const { userId1, userId2 } = req.params;
    const { status } = req.query;
    if (!isCurrentUser(req, userId1) && !isCurrentUser(req, userId2)) {
        return sendForbidden(res);
    }
    const filter = Friend.betweenUsers(userId1, userId2);
    // Two people can have asked each other at the same moment, which makes two of them
    const { deletedCount } = await Friend.deleteMany(status ? { ...filter, status } : filter);
    if (!deletedCount) {
        return res.status(404).json({ message: "Friend not found" });
    }
    return res.json({ message: "Friend deleted successfully" });
}, errorDetail(500, 'Error deleting friend')));

module.exports = router;
