import { useState, useEffect, useCallback, useRef } from "react";
import { useSocket } from "../context/SocketContext";
import { messageAPI } from "../utils/api";

const useChat = (roomId) => {
  const { socket } = useSocket();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [typingUsers, setTypingUsers] = useState([]);
  const typingTimeout = useRef(null);

  // Fetch initial messages
  useEffect(() => {
    if (!roomId) return;

    const fetchMessages = async () => {
      setLoading(true);
      try {
        const res = await messageAPI.getMessages(roomId, 1);
        setMessages(res.data.messages);
        setHasMore(res.data.hasMore);
        setPage(1);
      } catch (err) {
        console.error("Failed to fetch messages:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchMessages();
  }, [roomId]);

  // Load more messages (pagination)
  const loadMore = useCallback(async () => {
    if (!hasMore || loading) return;
    const nextPage = page + 1;
    setLoading(true);
    try {
      const res = await messageAPI.getMessages(roomId, nextPage);
      setMessages((prev) => [...res.data.messages, ...prev]);
      setHasMore(res.data.hasMore);
      setPage(nextPage);
    } finally {
      setLoading(false);
    }
  }, [roomId, page, hasMore, loading]);

  // Socket event listeners
  useEffect(() => {
    if (!socket || !roomId) return;

    socket.emit("joinRoom", roomId);
    socket.emit("markRead", { roomId });

    const onNewMessage = (message) => {
      if (message.room === roomId || message.room?._id === roomId) {
        setMessages((prev) => {
          // Prevent duplicates
          if (prev.some((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });
        // Mark as read immediately since user is in this room
        socket.emit("markRead", { roomId });
      }
    };

    const onMessageDeleted = ({ messageId }) => {
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
    };

    const onUserTyping = ({ username, roomId: typingRoomId }) => {
      if (typingRoomId !== roomId) return;
      setTypingUsers((prev) =>
        prev.includes(username) ? prev : [...prev, username]
      );
    };

    const onUserStoppedTyping = ({ userId, roomId: typingRoomId }) => {
      if (typingRoomId !== roomId) return;
      setTypingUsers((prev) => prev.filter((u) => u !== userId));
    };

    socket.on("newMessage", onNewMessage);
    socket.on("messageDeleted", onMessageDeleted);
    socket.on("userTyping", onUserTyping);
    socket.on("userStoppedTyping", onUserStoppedTyping);

    return () => {
      socket.off("newMessage", onNewMessage);
      socket.off("messageDeleted", onMessageDeleted);
      socket.off("userTyping", onUserTyping);
      socket.off("userStoppedTyping", onUserStoppedTyping);
    };
  }, [socket, roomId]);

  // Send a message
  const sendMessage = useCallback(
    (content) => {
      if (!socket || !roomId || !content.trim()) return;
      socket.emit("sendMessage", { roomId, content });
      socket.emit("stopTyping", { roomId });
    },
    [socket, roomId]
  );

  // Emit typing indicator
  const emitTyping = useCallback(() => {
    if (!socket || !roomId) return;
    socket.emit("typing", { roomId });

    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socket.emit("stopTyping", { roomId });
    }, 2000);
  }, [socket, roomId]);

  // Delete a message
  const deleteMessage = useCallback(
    (messageId) => {
      if (!socket) return;
      socket.emit("deleteMessage", { messageId, roomId });
    },
    [socket, roomId]
  );

  return {
    messages,
    loading,
    hasMore,
    typingUsers,
    sendMessage,
    emitTyping,
    deleteMessage,
    loadMore,
  };
};

export default useChat;
