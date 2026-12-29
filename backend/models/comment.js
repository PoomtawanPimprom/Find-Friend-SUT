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

module.exports = mongoose.model("Comment", commentSchema);