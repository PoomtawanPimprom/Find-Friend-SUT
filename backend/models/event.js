const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const isImage = require('../utils/isImage');

const eventSchema = new mongoose.Schema({
    eventId: String,
    image: { type: String, validate: isImage },
    name: { type: String, trim: true, required: true, maxlength: 100 },
    location: { type: String, trim: true, required: true, maxlength: 50 },
    date_time: { type: Date, required: true },
    description: { type: String, trim: true, required: true, maxlength: 200 },
    creator: { type: Schema.Types.ObjectId, ref: 'User', index: true },
}, { collection: 'event' });
module.exports = mongoose.model("Event", eventSchema);