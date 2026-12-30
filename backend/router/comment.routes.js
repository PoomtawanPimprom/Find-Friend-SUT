const express = require('express');
const mongoose = require('mongoose');
const Comment = require('../models/comment');
const Event = require('../models/event');
const authorization = require('../middleware/authentication');
const { isCurrentUser, sendForbidden } = require('../middleware/ownership');
const { routeHandler, errorObject, errorMessage } = require('../utils/routeHandler');

const router = express.Router();
const { ObjectId } = mongoose.Types;

const AUTHOR = { path: 'userId', select: 'name' };

const byNewest = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);

// GET getAllCommentsByEventID
router.get('/:objectId_event', authorization, routeHandler(async (req, res) => {
    // The id comes from the address of the page, and comments keep it as the database writes it
    const comments = await Comment.find({ eventObjId: req.params.objectId_event.toLowerCase() })
        .populate(AUTHOR)
        .populate({ path: 'replies', populate: AUTHOR })
        .sort({ createdAt: -1 })
        .exec();
    comments.forEach(comment => comment.replies.sort(byNewest));
    return res.status(200).json(comments);
}, errorMessage(500)));

/** Only true when it is certain: a comment that is saved must not be reported as failed, or it is sent twice. */
const isGone = async (event) => {
    try {
        return !await Event.exists({ _id: event._id });
    } catch (err) {
        console.error("Error looking for the event of a new comment:", err);
        return false;
    }
};

// POST createComment
router.post('/', authorization, routeHandler(async (req, res) => {
    const { comment, event_objectId } = req.body;
    const event = await Event.exists({ _id: event_objectId });
    if (!event) {
        return res.status(404).json({ message: 'Event not found' });
    }
    const newComment = new Comment({
        comment,
        // Not as it was sent: deleting the event looks for its id as the database writes it
        eventObjId: String(event._id),
        createdAt: Date.now(),
        userId: req.user._id
    });
    await newComment.save();
    // Deleting the event may have looked for its comments just before this one was saved
    if (await isGone(event)) {
        await Comment.deleteWithReplies([newComment]);
        return res.status(404).json({ message: 'Event not found' });
    }
    return res.status(201).json(newComment);
}, (err, res) => {
    console.error("Error creating comment:", err);
    return errorObject(400)(err, res);
}));

// POST createReplyComment
router.post('/reply', authorization, routeHandler(async (req, res) => {
    const { objParentComment, comment } = req.body;
    if (!await Comment.exists({ _id: objParentComment })) {
        return res.status(404).json({ message: 'Comment not found' });
    }
    const newComment = await new Comment({
        comment,
        createdAt: Date.now(),
        userId: req.user._id
    }).save();
    const parentComment = await Comment.findByIdAndUpdate(
        objParentComment,
        { $push: { replies: newComment._id } },
        { new: true }
    );
    if (!parentComment) {
        // Deleted in the meantime: nobody would ever see the reply
        await Comment.findByIdAndDelete(newComment._id);
        return res.status(404).json({ message: 'Comment not found' });
    }
    return res.status(201).json({ newComment, parentComment });
}, errorMessage(400)));

// PUT updateCommentByCommentID (author only)
router.put('/edit/:object_commentId', authorization, routeHandler(async (req, res) => {
    const _id = req.params.object_commentId;
    if (!ObjectId.isValid(_id)) {
        return res.status(400).send('Invalid ID');
    }
    const comment = await Comment.findById(_id);
    if (!comment) {
        return res.status(404).json({ message: 'Comment not found' });
    }
    if (!isCurrentUser(req, comment.userId)) {
        return sendForbidden(res);
    }
    const updatedComment = await Comment.findByIdAndUpdate(
        _id,
        { comment: req.body.comment, updateAt: Date.now() },
        { new: true, runValidators: true }
    );
    return res.status(201).json(updatedComment);
}, errorObject(400)));

// DELETE commentById (author only; also deletes its replies)
router.delete('/:object_commentId', authorization, routeHandler(async (req, res) => {
    const _id = req.params.object_commentId;
    const comment = await Comment.findById(_id);
    if (!comment) {
        return res.status(404).json({ message: 'Comment not found' });
    }
    if (!isCurrentUser(req, comment.userId)) {
        return sendForbidden(res);
    }
    await Comment.deleteWithReplies([comment]);
    // When it was a reply itself
    await Comment.updateMany({ replies: _id }, { $pull: { replies: _id } });
    return res.status(200).json('delete complete!');
}, errorObject(400)));

module.exports = router;
