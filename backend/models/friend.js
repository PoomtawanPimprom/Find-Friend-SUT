const mongoose = require("mongoose");

const friendSchema = new mongoose.Schema({
    userId1: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    userId2: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    status: {
        type: String,
        default: 'pending',
        required: true
    },
    createAt: {
        type: Date,
        default: Date.now,
        required: true
    }
}, { versionKey: false, collection: 'friend' });

friendSchema.index({ userId1: 1, status: 1 });
friendSchema.index({ userId2: 1, status: 1 });

// Filter matching the friendship of two users, whichever of them sent the request
friendSchema.statics.betweenUsers = (userA, userB) => ({
    $or: [
        { userId1: userA, userId2: userB },
        { userId1: userB, userId2: userA }
    ]
});

module.exports = mongoose.model("Friend", friendSchema);
