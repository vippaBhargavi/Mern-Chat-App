const express = require("express");
const router = express.Router();
const { getMessages, sendMessage, deleteMessage } = require("../controllers/messageController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect); // All routes require auth

router.get("/:roomId", getMessages);
router.post("/:roomId", sendMessage);
router.delete("/:messageId", deleteMessage);

module.exports = router;
