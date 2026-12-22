const express = require('express');
const mongoose = require('mongoose');
const Comment = require('../models/comment');
const authorization = require('../middleware/authentication');
const { routeHandler, errorObject, errorMessage } = require('../utils/routeHandler');

const router = express.Router();
const { ObjectId } = mongoose.Types;

const AUTHOR = { path: 'userId', select: 'name image' };

const byNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);

// GET getAllCommentsByEventID
router.get('/:objectId_event', authorization, routeHandler(async (req, res) => {
    const comments = await Comment.find({ eventObjId: req.params.objectId_event })
        .populate(AUTHOR)
        .populate({ path: 'replies', populate: AUTHOR })
        .sort({ createdAt: -1 })
        .exec();
    comments.forEach(comment => comment.replies.sort(byNewest));
    return res.status(200).json(comments);
}, errorMessage(500)));

// POST createComment
router.post('/', authorization, routeHandler(async (req, res) => {
    const { comment, event_objectId, object_userId } = req.body;
    const newComment = new Comment({
        comment,
        eventObjId: event_objectId,
        createdAt: Date.now(),
        userId: new ObjectId(object_userId)
    });
    await newComment.save();
    return res.status(201).json(newComment);
}, (err, res) => {
    console.error("Error creating comment:", err);
    return errorObject(400)(err, res);
}));

// POST createReplyComment
router.post('/reply', authorization, routeHandler(async (req, res) => {
    const { objParentComment, comment, object_userId } = req.body;
    const newComment = await new Comment({
        comment,
        createdAt: Date.now(),
        userId: new ObjectId(object_userId)
    }).save();
    const parentComment = await Comment.findByIdAndUpdate(
        objParentComment,
        { $push: { replies: newComment._id } },
        { new: true }
    );
    return res.status(201).json({ newComment, parentComment });
}, errorMessage(400)));

// PUT updateCommentByCommentID
router.put('/edit/:object_commentId', authorization, routeHandler(async (req, res) => {
    const _id = req.params.object_commentId;
    if (!ObjectId.isValid(_id)) {
        return res.status(400).send('Invalid ID');
    }
    const updatedComment = await Comment.findByIdAndUpdate(
        _id,
        { comment: req.body.comment, updateAt: Date.now() },
        { new: true }
    );
    return res.status(201).json(updatedComment);
}, errorObject(400)));

// DELETE commentById (also deletes its replies)
router.delete('/:object_commentId', authorization, routeHandler(async (req, res) => {
    const _id = req.params.object_commentId;
    const comment = await Comment.findById(_id);
    if (!comment) {
        return res.status(404).json({ message: 'Comment not found' });
    }
    await Comment.deleteMany({ _id: { $in: comment.replies } });
    await Comment.findByIdAndDelete(_id);
    return res.status(200).json('delete complete!');
}, errorObject(400)));

module.exports = router;
