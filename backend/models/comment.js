const mongoose = require("mongoose");
const commentSchema = new mongoose.Schema({
    comment: { type: String, trim: true, required: true, maxlength: 100 },
    eventObjId: { type: String, index: true },
    createdAt: Date,
    updateAt: Date,
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    replies: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Comment'
    }]
}, { collection: 'comment' });

/** Deletes the comments and every reply to them, including replies that are sent in the meantime. */
commentSchema.statics.deleteWithReplies = async function (comments) {
    const deleteReplies = (ids) => this.deleteMany({ _id: mongoose.trusted({ $in: ids }) });
    // The comments go after their replies, so that trying again works when this fails halfway
    await deleteReplies(comments.flatMap(({ replies }) => replies));
    const deleted = await Promise.all(comments.map(({ _id }) => this.findByIdAndDelete(_id)));
    const lateReplies = deleted.flatMap(comment => comment?.replies ?? []);
    if (lateReplies.length) await deleteReplies(lateReplies);
};

module.exports = mongoose.model("Comment", commentSchema);