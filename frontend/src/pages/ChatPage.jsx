import React, { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import ChatWindow from "../components/ChatWindow";
import { roomAPI } from "../utils/api";
import { useSocket } from "../context/SocketContext";
import "./ChatPage.css";

const ChatPage = () => {
  const { socket } = useSocket();
  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [loadingRooms, setLoadingRooms] = useState(true);

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const res = await roomAPI.getRooms();
        setRooms(res.data);
      } catch (err) {
        console.error("Failed to fetch rooms:", err);
      } finally {
        setLoadingRooms(false);
      }
    };
    fetchRooms();
  }, []);

  // Listen for room updates from socket
  useEffect(() => {
    if (!socket) return;

    const onRoomUpdated = ({ roomId, lastMessage }) => {
      setRooms((prev) =>
        prev
          .map((r) => (r._id === roomId ? { ...r, lastMessage } : r))
          .sort((a, b) => {
            const aTime = a.lastMessage?.createdAt || a.updatedAt;
            const bTime = b.lastMessage?.createdAt || b.updatedAt;
            return new Date(bTime) - new Date(aTime);
          })
      );
    };

    socket.on("roomUpdated", onRoomUpdated);
    return () => socket.off("roomUpdated", onRoomUpdated);
  }, [socket]);

  const handleRoomsUpdate = (newRoom) => {
    setRooms((prev) => {
      const exists = prev.find((r) => r._id === newRoom._id);
      if (exists) return prev;
      return [newRoom, ...prev];
    });
  };

  if (loadingRooms) {
    return (
      <div className="chat-page-loading">
        <div className="spinner" />
        <p>Loading chats...</p>
      </div>
    );
  }

  return (
    <div className="chat-page">
      <Sidebar
        rooms={rooms}
        selectedRoom={selectedRoom}
        onSelectRoom={setSelectedRoom}
        onRoomsUpdate={handleRoomsUpdate}
      />
      <ChatWindow room={selectedRoom} />
    </div>
  );
};

export default ChatPage;
