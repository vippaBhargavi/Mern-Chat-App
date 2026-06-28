const express = require("express");
const router = express.Router();
const {
  getRooms,
  createPrivateRoom,
  createGroupRoom,
  searchUsers,
} = require("../controllers/roomController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.get("/", getRooms);
router.get("/users/search", searchUsers);
router.post("/private", createPrivateRoom);
router.post("/group", createGroupRoom);

module.exports = router;
