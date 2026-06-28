# 💬 MERN Chat App

A full-stack real-time chat application built with the **MERN stack** (MongoDB, Express, React, Node.js) and **Socket.io** for WebSocket-based messaging.

---

## 🚀 Features

| Feature | Tech Used |
|---|---|
| Real-time messaging | Socket.io WebSockets |
| JWT Authentication | jsonwebtoken + bcryptjs |
| Private & Group chats | MongoDB Rooms schema |
| Online presence / status | Socket.io events |
| Typing indicators | Socket.io emit |
| Message pagination | Mongoose skip/limit |
| Message deletion (soft) | MongoDB `deletedAt` field |
| Unread / read receipts | `readBy` array in Message |
| User search | MongoDB `$regex` query |
| Auto-avatars | DiceBear API |

---

## 🗂 Project Structure

```
mern-chat/
├── backend/
│   ├── config/
│   │   └── db.js              # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js  # Register, Login, GetMe
│   │   ├── messageController.js
│   │   └── roomController.js
│   ├── middleware/
│   │   └── authMiddleware.js  # JWT protect + socketAuth
│   ├── models/
│   │   ├── User.js            # Mongoose schema
│   │   ├── Message.js
│   │   └── Room.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── messageRoutes.js
│   │   └── roomRoutes.js
│   ├── socketHandler.js       # All Socket.io events
│   ├── server.js              # Express + Socket.io entry
│   ├── package.json
│   └── .env.example
│
└── frontend/
    ├── public/
    │   └── index.html
    └── src/
        ├── components/
        │   ├── Sidebar.jsx      # Room list + user search
        │   ├── ChatWindow.jsx   # Messages UI
        │   └── PrivateRoute.jsx
        ├── context/
        │   ├── AuthContext.jsx  # Global auth state
        │   └── SocketContext.jsx # Socket connection
        ├── hooks/
        │   └── useChat.js       # Message logic + socket events
        ├── pages/
        │   ├── AuthPage.jsx     # Login / Register
        │   └── ChatPage.jsx     # Main layout
        ├── utils/
        │   └── api.js           # Axios instance + API calls
        └── App.js               # Router + Context providers
```

---

## ⚙️ Setup & Running

### Prerequisites
- Node.js v18+
- MongoDB (local or MongoDB Atlas)

### 1. Clone & Install

```bash
# Backend
cd backend
cp .env.example .env      # Fill in MONGO_URI and JWT_SECRET
npm install
npm run dev               # Starts on http://localhost:5000

# Frontend (new terminal)
cd frontend
npm install
npm start                 # Starts on http://localhost:3000
```

### 2. Environment Variables

**backend/.env**
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/mern-chat
JWT_SECRET=your_super_secret_key
NODE_ENV=development
CLIENT_URL=http://localhost:3000
```

---

## 🔌 API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login, get JWT |
| GET | `/api/auth/me` | Get current user |

### Rooms
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/rooms` | Get user's rooms |
| GET | `/api/rooms/users/search?query=` | Search users |
| POST | `/api/rooms/private` | Start private chat |
| POST | `/api/rooms/group` | Create group chat |

### Messages
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/messages/:roomId` | Get messages (paginated) |
| POST | `/api/messages/:roomId` | Send a message |
| DELETE | `/api/messages/:messageId` | Delete a message |

---

## ⚡ Socket.io Events

### Client → Server
| Event | Payload | Description |
|---|---|---|
| `sendMessage` | `{ roomId, content }` | Send a message |
| `typing` | `{ roomId }` | Start typing |
| `stopTyping` | `{ roomId }` | Stop typing |
| `markRead` | `{ roomId }` | Mark messages as read |
| `deleteMessage` | `{ messageId, roomId }` | Delete a message |

### Server → Client
| Event | Payload | Description |
|---|---|---|
| `newMessage` | `Message object` | Broadcast new message |
| `userTyping` | `{ userId, username, roomId }` | Typing indicator |
| `userStoppedTyping` | `{ userId, roomId }` | Stop typing |
| `messageDeleted` | `{ messageId, roomId }` | Message removed |
| `userStatusChange` | `{ userId, status }` | Online/offline |
| `roomUpdated` | `{ roomId, lastMessage }` | Sidebar refresh |

---

## 🛠 Key Technical Decisions

- **Socket auth via handshake**: JWT passed in `socket.handshake.auth.token` (not headers), which is the Socket.io way
- **Multi-socket per user**: A user can be logged in on multiple tabs. Online status only clears when ALL sockets disconnect
- **Soft delete**: Messages use `deletedAt` timestamp instead of hard delete, preserving conversation history integrity
- **Message grouping**: Frontend groups consecutive messages from the same user within 5 minutes for a cleaner UI
- **Pagination**: Messages load latest 50, with infinite scroll upward to load earlier messages

---

## 🎯 Interview Talking Points

1. **WebSockets vs HTTP polling** — why Socket.io was chosen
2. **JWT stateless auth** — how `protect` middleware + `socketAuth` work
3. **MongoDB schema design** — referencing vs embedding, indexes
4. **React Context + custom hooks** — separation of socket logic into `useChat`
5. **Scalability** — mention Redis adapter for multi-server Socket.io, horizontal scaling
6. **Security** — password hashing (bcrypt), JWT expiry, room membership validation before every DB op
