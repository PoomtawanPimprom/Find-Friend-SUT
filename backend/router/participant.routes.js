const express = require("express");
const Participant = require("../models/participant");
const User = require("../models/user");
const authorization = require("../middleware/authentication");
const { isCurrentUser, sendForbidden } = require("../middleware/ownership");
const { routeHandler, errorObject } = require("../utils/routeHandler");
const nextSequentialId = require("../utils/nextSequentialId");

const router = express.Router();

// GET participant by member and event (used to choose the join/leave button)
router.get("/", authorization, routeHandler(async (req, res) => {
  const { member, eventId } = req.query;
  const participant = await Participant.findOne({ member, eventId })
    .populate("member", User.PRIVATE_FIELDS)
    .populate("eventId");
  if (!participant) {
    return res.status(404).json("Participant not found.");
  }
  return res.json(participant);
}, errorObject(500)));

// POST create participant (member and eventId are ObjectIds)
router.post("/", authorization, routeHandler(async (req, res) => {
  const { member, eventId, status } = req.body;
  if (!isCurrentUser(req, member)) {
    return sendForbidden(res);
  }
  const newParticipant = new Participant({
    participantId: await nextSequentialId(Participant, "participantId"),
    member,
    eventId,
    status,
  });
  await newParticipant.save();
  return res.status(201).json(newParticipant);
}, errorObject(400)));

// DELETE participant by member and event
router.delete("/", authorization, routeHandler(async (req, res) => {
  const { member, eventId } = req.query;
  if (!isCurrentUser(req, member)) {
    return sendForbidden(res);
  }
  const deletedParticipant = await Participant.findOneAndDelete({ member, eventId });
  if (!deletedParticipant) {
    return res.status(404).json("Participant not found.");
  }
  return res.status(200).json("Delete complete!");
}, errorObject(400)));

// GET latest participantId
router.get("/latest/participantId", authorization, routeHandler(async (req, res) => {
  const latestParticipant = await Participant.findOne().sort({ participantId: -1 });
  if (!latestParticipant) {
    return res.status(404).json({ message: "No participants found" });
  }
  return res.status(200).json({ latestParticipantId: latestParticipant.participantId });
}, errorObject(500)));

// GET number of participants of an event
router.get("/count/:objectId", authorization, routeHandler(async (req, res) => {
  const count = await Participant.countDocuments({ eventId: req.params.objectId });
  return res.status(200).json({ count });
}, errorObject(500)));

// GET who joined which event, for every event
router.get("/joined", authorization, routeHandler(async (req, res) => {
  const participants = await Participant.find({ status: "เข้าร่วม" }).select("member eventId -_id");
  return res.status(200).json(participants);
}, errorObject(500)));

// GET name and image of everyone who joined an event
router.get("/event/:objectId", authorization, routeHandler(async (req, res) => {
  const participants = await Participant.find({ eventId: req.params.objectId, status: "เข้าร่วม" })
    .populate("member", "name image");
  // A participant whose account is gone populates as null
  return res.status(200).json(participants.map(({ member }) => member).filter(Boolean));
}, errorObject(500)));

module.exports = router;
