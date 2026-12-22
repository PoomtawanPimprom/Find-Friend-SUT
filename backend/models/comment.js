const mongoose = require("mongoose");
const commentSchema = new mongoose.Schema({
    comment: String,
    eventObjId: String,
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