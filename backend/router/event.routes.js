const express = require("express");
const Event = require("../models/event");
const User = require("../models/user");
const Comment = require("../models/comment");
const Participant = require("../models/participant");
const mongoose = require("mongoose");
const authorization = require("../middleware/authentication");
const { isCurrentUser, sendForbidden } = require("../middleware/ownership");
const { routeHandler, errorObject } = require("../utils/routeHandler");
const nextSequentialId = require("../utils/nextSequentialId");

const router = express.Router();

// GET all events, newest first. Without the images, which are by far the largest part: GET /event/:objectId has them.
router.get("/", authorization, routeHandler(async (req, res) => {
  const events = await Event.find().select("-image").sort({ _id: -1 }).lean();
  return res.json(events);
}, errorObject(500)));

// GET event by ObjectId
router.get("/:objectId", authorization, routeHandler(async (req, res) => {
  const event = await Event.findOne({ _id: req.params.objectId });
  return res.json(event);
}, errorObject(500)));

// GET events created by a user
router.get("/creator/:creatorId", authorization, routeHandler(async (req, res) => {
  const events = await Event.find({ creator: req.params.creatorId });
  return res.status(200).json(events);
}, (err, res) => res.status(500).json({ error: err.message })));

// POST create event
router.post("/", authorization, routeHandler(async (req, res) => {
  const { image, name, location, date_time, description } = req.body;
  const newEvent = new Event({
    eventId: await nextSequentialId(Event, "eventId"),
    image,
    name,
    location,
    date_time,
    description,
    creator: req.user._id,
  });
  await newEvent.save();
  return res.status(201).json(newEvent);
}, (err, res) => {
  console.error("Error creating event:", err);
  return res.status(400).json({ error: err.message });
}));

// PUT update event by ObjectId (creator only; eventId and creator are never changed)
router.put("/:objectId", authorization, routeHandler(async (req, res) => {
  const { eventId, creator, ...updateData } = req.body;
  const event = await Event.findById(req.params.objectId);
  if (!event) {
    return res.status(404).json({ message: "Event not found" });
  }
  if (!isCurrentUser(req, event.creator)) {
    return sendForbidden(res);
  }
  const updatedEvent = await Event.findByIdAndUpdate(
    req.params.objectId,
    { $set: updateData },
    { new: true, runValidators: true }
  );
  if (!updatedEvent) {
    return res.status(404).json({ message: "Event not found" });
  }
  return res.status(200).json(updatedEvent);
}, errorObject(400)));

const deleteParticipantsAndComments = async (eventObjectId) => {
  const eventObjId = String(eventObjectId);
  const comments = await Comment.find({ eventObjId }).select("replies");
  const replies = comments.flatMap(comment => comment.replies);
  await Promise.all([
    Participant.deleteMany({ eventId: eventObjectId }),
    Comment.deleteMany({ _id: mongoose.trusted({ $in: replies }) }),
  ]);
  // Last, because they are needed to find the replies
  await Comment.deleteMany({ eventObjId });
};

// DELETE event by ObjectId (creator only), with its participants and comments
router.delete("/:objectId", authorization, routeHandler(async (req, res) => {
  const event = await Event.findById(req.params.objectId);
  if (!event) {
    return res.status(404).json({ message: "Event not found" });
  }
  if (!isCurrentUser(req, event.creator)) {
    return sendForbidden(res);
  }
  // The event goes after them, so that deleting it again works when this fails halfway
  await deleteParticipantsAndComments(event._id);
  await Event.findByIdAndDelete(event._id);
  // Once more, for anyone who joined or commented in the meantime
  await deleteParticipantsAndComments(event._id);
  return res.status(200).json("Delete complete!");
}, errorObject(400)));

// GET latest eventId
router.get("/latest/eventId", authorization, routeHandler(async (req, res) => {
  const latestEvent = await Event.findOne().sort({ eventId: -1 });
  if (!latestEvent) {
    return res.status(404).json({ message: "No events found" });
  }
  return res.status(200).json({ latestEventId: latestEvent.eventId });
}, errorObject(500)));

// GET username by user ObjectId
router.get("/username/:objectId", authorization, routeHandler(async (req, res) => {
  const user = await User.findById(req.params.objectId).select("username");
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  return res.status(200).json({ username: user.username });
}, errorObject(500)));

module.exports = router;
