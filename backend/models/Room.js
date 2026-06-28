const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
    },
    type: {
      type: String,
      enum: ["private", "group"],
      default: "private",
    },
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
    },
    avatar: {
      type: String,
      default: null,
    },
    description: {
      type: String,
      maxlength: [200, "Description cannot exceed 200 characters"],
    },
  },
  { timestamps: true }
);

// For private chats, generate a unique room name from member IDs
roomSchema.statics.findPrivateRoom = async function (userId1, userId2) {
  return this.findOne({
    type: "private",
    members: { $all: [userId1, userId2], $size: 2 },
  });
};

module.exports = mongoose.model("Room", roomSchema);
