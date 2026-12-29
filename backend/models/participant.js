const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const participantSchema = new mongoose.Schema({
    participantId: Number,
    member: { type: Schema.Types.ObjectId, ref: 'User' },
    eventId: { type: Schema.Types.ObjectId, ref: 'Event' },
    status: String,
}, { collection: 'participant' });
// Not unique: older data can hold the same person twice
participantSchema.index({ eventId: 1, member: 1 });
module.exports = mongoose.model("Participant", participantSchema);