const Room = require("../models/Room");
const User = require("../models/User");
const Message = require("../models/Message");

// @route  GET /api/rooms
// @desc   Get all rooms for current user
// @access Private
const getRooms = async (req, res) => {
  try {
    const rooms = await Room.find({ members: req.user._id })
      .populate("members", "username avatar status")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "username" },
      })
      .sort({ updatedAt: -1 });

    res.json(rooms);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route  POST /api/rooms/private
// @desc   Create or get a private room between two users
// @access Private
const createPrivateRoom = async (req, res) => {
  try {
    const { userId } = req.body;

    if (userId === req.user._id.toString()) {
      return res.status(400).json({ message: "Cannot create chat with yourself" });
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if private room already exists
    let room = await Room.findPrivateRoom(req.user._id, userId);

    if (!room) {
      room = await Room.create({
        type: "private",
        members: [req.user._id, userId],
      });
    }

    await room.populate("members", "username avatar status");
    res.status(201).json(room);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route  POST /api/rooms/group
// @desc   Create a group room
// @access Private
const createGroupRoom = async (req, res) => {
  try {
    const { name, members, description } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({ message: "Group name is required" });
    }

    if (!members || members.length < 1) {
      return res.status(400).json({ message: "Add at least one member" });
    }

    const allMembers = [...new Set([req.user._id.toString(), ...members])];

    const room = await Room.create({
      name: name.trim(),
      type: "group",
      members: allMembers,
      admin: req.user._id,
      description,
      avatar: `https://api.dicebear.com/7.x/identicon/svg?seed=${name}`,
    });

    // Add system message
    await Message.create({
      sender: req.user._id,
      room: room._id,
      content: `${req.user.username} created the group "${name}"`,
      type: "system",
    });

    await room.populate("members", "username avatar status");
    res.status(201).json(room);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @route  GET /api/rooms/users/search
// @desc   Search users to start a chat
// @access Private
const searchUsers = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) return res.json([]);

    const users = await User.find({
      $and: [
        { _id: { $ne: req.user._id } },
        {
          $or: [
            { username: { $regex: query, $options: "i" } },
            { email: { $regex: query, $options: "i" } },
          ],
        },
      ],
    })
      .select("username email avatar status")
      .limit(10);

    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getRooms, createPrivateRoom, createGroupRoom, searchUsers };
