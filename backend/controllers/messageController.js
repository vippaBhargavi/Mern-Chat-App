const Message = require("../models/Message");
const Room = require("../models/Room");

// @route  GET /api/messages/:roomId
// @desc   Get messages for a room (paginated)
// @access Private
const getMessages = async (req, res) => {
  try {
    const { roomId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    // Verify user is a member of the room
    const room = await Room.findOne({
      _id: roomId,
      members: req.user._id,
    });
    if (!room) {
      return res.status(403).json({ message: "Access denied" });
    }

    const messages = await Message.find({
      room: roomId,
      deletedAt: null,
    })
      .populate("sender", "username avatar")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Message.countDocuments({ room: roomId, deletedAt: null });

    res.json({
      messages: messages.reverse(), // Return in chronological order
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      hasMore: skip + messages.length < total,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route  POST /api/messages/:roomId
// @desc   Send a message in a room
// @access Private
const sendMessage = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { content } = req.body;

    if (!content?.trim()) {
      return res.status(400).json({ message: "Message content is required" });
    }

    const room = await Room.findOne({ _id: roomId, members: req.user._id });
    if (!room) {
      return res.status(403).json({ message: "Access denied" });
    }

    const message = await Message.create({
      sender: req.user._id,
      room: roomId,
      content: content.trim(),
    });

    // Update room's last message
    room.lastMessage = message._id;
    await room.save();

    const populated = await message.populate("sender", "username avatar");

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route  DELETE /api/messages/:messageId
// @desc   Soft delete a message
// @access Private
const deleteMessage = async (req, res) => {
  try {
    const message = await Message.findOne({
      _id: req.params.messageId,
      sender: req.user._id,
    });

    if (!message) {
      return res.status(404).json({ message: "Message not found or unauthorized" });
    }

    message.deletedAt = new Date();
    await message.save();

    res.json({ message: "Message deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getMessages, sendMessage, deleteMessage };
