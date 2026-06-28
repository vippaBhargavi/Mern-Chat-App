const Message = require("./models/Message");
const Room = require("./models/Room");
const User = require("./models/User");
const { socketAuth } = require("./middleware/authMiddleware");

const setupSocket = (io) => {
  // Authenticate every socket connection
  io.use(socketAuth);

  // Track online users: { userId -> Set of socketIds }
  const onlineUsers = new Map();

  io.on("connection", async (socket) => {
    const userId = socket.user._id.toString();
    console.log(`🔌 User connected: ${socket.user.username} (${socket.id})`);

    // Track socket for this user
    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);

    // Update user status to online
    await User.findByIdAndUpdate(userId, { status: "online" });

    // Notify others this user is online
    socket.broadcast.emit("userStatusChange", { userId, status: "online" });

    // Join all rooms the user belongs to
    const rooms = await Room.find({ members: userId });
    rooms.forEach((room) => socket.join(room._id.toString()));
    socket.emit("roomsJoined", rooms.map((r) => r._id));

    // ── SEND MESSAGE ──────────────────────────────────────────
    socket.on("sendMessage", async ({ roomId, content }) => {
      try {
        if (!content?.trim()) return;

        const room = await Room.findOne({ _id: roomId, members: userId });
        if (!room) return socket.emit("error", "Access denied");

        const message = await Message.create({
          sender: userId,
          room: roomId,
          content: content.trim(),
        });

        room.lastMessage = message._id;
        await room.save();

        const populated = await message.populate("sender", "username avatar");

        // Emit to all members in the room (including sender)
        io.to(roomId).emit("newMessage", populated);

        // Emit room update to sidebar
        io.to(roomId).emit("roomUpdated", { roomId, lastMessage: populated });
      } catch (err) {
        socket.emit("error", "Failed to send message");
      }
    });

    // ── TYPING INDICATORS ─────────────────────────────────────
    socket.on("typing", ({ roomId }) => {
      socket.to(roomId).emit("userTyping", {
        userId,
        username: socket.user.username,
        roomId,
      });
    });

    socket.on("stopTyping", ({ roomId }) => {
      socket.to(roomId).emit("userStoppedTyping", { userId, roomId });
    });

    // ── JOIN / LEAVE ROOM ─────────────────────────────────────
    socket.on("joinRoom", (roomId) => {
      socket.join(roomId);
    });

    socket.on("leaveRoom", (roomId) => {
      socket.leave(roomId);
    });

    // ── MARK MESSAGES AS READ ─────────────────────────────────
    socket.on("markRead", async ({ roomId }) => {
      await Message.updateMany(
        { room: roomId, readBy: { $ne: userId } },
        { $addToSet: { readBy: userId } }
      );
      socket.to(roomId).emit("messagesRead", { roomId, userId });
    });

    // ── DELETE MESSAGE ────────────────────────────────────────
    socket.on("deleteMessage", async ({ messageId, roomId }) => {
      const message = await Message.findOne({ _id: messageId, sender: userId });
      if (!message) return socket.emit("error", "Not authorized");

      message.deletedAt = new Date();
      await message.save();

      io.to(roomId).emit("messageDeleted", { messageId, roomId });
    });

    // ── DISCONNECT ────────────────────────────────────────────
    socket.on("disconnect", async () => {
      console.log(`🔌 User disconnected: ${socket.user.username}`);

      const userSockets = onlineUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          onlineUsers.delete(userId);
          // Update user to offline only if no more active sockets
          await User.findByIdAndUpdate(userId, {
            status: "offline",
            lastSeen: new Date(),
          });
          socket.broadcast.emit("userStatusChange", {
            userId,
            status: "offline",
          });
        }
      }
    });
  });
};

module.exports = setupSocket;
