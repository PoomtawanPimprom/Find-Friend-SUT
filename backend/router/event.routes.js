const express = require("express");
const mongoose = require("mongoose");
const Event = require("../models/event");
const User = require("../models/user");
const authorization = require("../middleware/authentication");
const { routeHandler, errorObject } = require("../utils/routeHandler");
const nextSequentialId = require("../utils/nextSequentialId");

const router = express.Router();

// GET all events, newest eventId first
router.get("/", authorization, routeHandler(async (req, res) => {
  const events = await Event.find().sort({ eventId: -1 });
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
  const { image, name, location, date_time, description, creator } = req.body;
  const newEvent = new Event({
    eventId: await nextSequentialId(Event, "eventId"),
    image,
    name,
    location,
    date_time,
    description,
    creator: new mongoose.Types.ObjectId(creator),
  });
  await newEvent.save();
  return res.status(201).json(newEvent);
}, (err, res) => {
  console.error("Error creating event:", err);
  return res.status(400).json({ error: err.message });
}));

// PUT update event by ObjectId (eventId itself is never changed)
router.put("/:objectId", authorization, routeHandler(async (req, res) => {
  const { eventId, ...updateData } = req.body;
  const updatedEvent = await Event.findByIdAndUpdate(
    req.params.objectId,
    { $set: updateData },
    { new: true }
  );
  if (!updatedEvent) {
    return res.status(404).json({ message: "Event not found" });
  }
  return res.status(200).json(updatedEvent);
}, errorObject(400)));

// DELETE event by ObjectId
router.delete("/:objectId", authorization, routeHandler(async (req, res) => {
  const deletedEvent = await Event.findByIdAndDelete(req.params.objectId);
  if (!deletedEvent) {
    return res.status(404).json({ message: "Event not found" });
  }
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
  const user = await User.findById(req.params.objectId);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  return res.status(200).json({ username: user.username });
}, errorObject(500)));

module.exports = router;
