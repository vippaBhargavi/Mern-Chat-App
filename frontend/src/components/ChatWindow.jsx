import React, { useRef, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import useChat from "../hooks/useChat";
import { format } from "date-fns";
import "./ChatWindow.css";

const ChatWindow = ({ room, onBack }) => {
  const { user } = useAuth();
  const { isOnline } = useSocket();
  const { messages, loading, hasMore, typingUsers, sendMessage, emitTyping, deleteMessage, loadMore } =
    useChat(room?._id);
  const [input, setInput] = useState("");
  const [hoveredMsg, setHoveredMsg] = useState(null);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleScroll = () => {
    if (messagesContainerRef.current?.scrollTop === 0 && hasMore) {
      loadMore();
    }
  };

  const handleSend = (e) => {
    e?.preventDefault();
    if (!input.trim()) return;
    sendMessage(input.trim());
    setInput("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const getRoomName = () => {
    if (!room) return "";
    if (room.type === "group") return room.name;
    const other = room.members?.find((m) => m._id !== user?._id);
    return other?.username || "Unknown";
  };

  const getRoomAvatar = () => {
    if (!room) return "";
    if (room.type === "group") return room.avatar;
    const other = room.members?.find((m) => m._id !== user?._id);
    return other?.avatar;
  };

  const getOtherUser = () => {
    if (!room || room.type === "group") return null;
    return room.members?.find((m) => m._id !== user?._id);
  };

  const otherUser = getOtherUser();

  if (!room) {
    return (
      <div className="chat-empty">
        <div className="chat-empty-content">
          <div className="chat-empty-icon">💬</div>
          <h2>Welcome to ChatApp</h2>
          <p>Select a conversation or search for a user to start chatting</p>
        </div>
      </div>
    );
  }

  const groupMessages = (msgs) => {
    const groups = [];
    msgs.forEach((msg, i) => {
      const prev = msgs[i - 1];
      const isSameUser = prev?.sender?._id === msg.sender?._id;
      const timeDiff = prev
        ? new Date(msg.createdAt) - new Date(prev.createdAt)
        : Infinity;
      const isGrouped = isSameUser && timeDiff < 5 * 60 * 1000;
      groups.push({ ...msg, isGrouped });
    });
    return groups;
  };

  const grouped = groupMessages(messages);

  return (
    <div className="chat-window">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-info">
          {/* Back button - mobile only */}
          {onBack && (
            <button
              onClick={onBack}
              style={{
                background: "none",
                border: "none",
                color: "#e2e8f0",
                fontSize: "1.4rem",
                cursor: "pointer",
                marginRight: "0.5rem",
                padding: "4px 8px",
                display: "flex",
                alignItems: "center",
              }}
            >
              ←
            </button>
          )}
          <div className="chat-avatar-wrap">
            <img
              src={getRoomAvatar()}
              alt={getRoomName()}
              className="chat-avatar"
            />
            {room.type === "private" && otherUser && (
              <span
                className={`chat-status-dot ${
                  isOnline(otherUser._id) ? "online" : "offline"
                }`}
              />
            )}
          </div>
          <div>
            <div className="chat-header-name">{getRoomName()}</div>
            <div className="chat-header-sub">
              {room.type === "group"
                ? `${room.members?.length} members`
                : otherUser && isOnline(otherUser._id)
                ? "Active now"
                : "Offline"}
            </div>
          </div>
        </div>
        <div className="chat-header-actions">
          {room.type === "group" && (
            <span className="group-badge">Group</span>
          )}
        </div>
      </div>

      {/* Messages */}
      <div
        className="messages-container"
        ref={messagesContainerRef}
        onScroll={handleScroll}
      >
        {loading && <div className="loading-msgs">Loading messages...</div>}
        {hasMore && !loading && (
          <button className="load-more-btn" onClick={loadMore}>
            Load earlier messages
          </button>
        )}

        {grouped.map((msg) => {
          const isOwn = msg.sender?._id === user?._id;
          const isSystem = msg.type === "system";

          if (isSystem) {
            return (
              <div key={msg._id} className="system-message">
                {msg.content}
              </div>
            );
          }

          return (
            <div
              key={msg._id}
              className={`message-row ${isOwn ? "own" : "other"} ${
                msg.isGrouped ? "grouped" : ""
              }`}
              onMouseEnter={() => setHoveredMsg(msg._id)}
              onMouseLeave={() => setHoveredMsg(null)}
            >
              {!isOwn && !msg.isGrouped && (
                <img
                  src={msg.sender?.avatar}
                  alt={msg.sender?.username}
                  className="msg-avatar"
                />
              )}
              {!isOwn && msg.isGrouped && (
                <div className="msg-avatar-placeholder" />
              )}

              <div className="message-content-wrap">
                {!msg.isGrouped && (
                  <div className={`msg-meta ${isOwn ? "own" : ""}`}>
                    {!isOwn && (
                      <span className="msg-sender">
                        {msg.sender?.username}
                      </span>
                    )}
                    <span className="msg-time">
                      {format(new Date(msg.createdAt), "h:mm a")}
                    </span>
                  </div>
                )}
                <div className={`message-bubble ${isOwn ? "own" : "other"}`}>
                  {msg.content}
                  {hoveredMsg === msg._id && isOwn && (
                    <button
                      className="delete-msg-btn"
                      onClick={() => deleteMessage(msg._id)}
                      title="Delete"
                    >
                      🗑
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {typingUsers.length > 0 && (
          <div className="typing-indicator">
            <div className="typing-dots">
              <span />
              <span />
              <span />
            </div>
            <span className="typing-text">
              {typingUsers.join(", ")}{" "}
              {typingUsers.length === 1 ? "is" : "are"} typing...
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="chat-input-area">
        <textarea
          className="chat-input"
          placeholder={`Message ${getRoomName()}...`}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            emitTyping();
          }}
          onKeyDown={handleKeyDown}
          rows={1}
        />
        <button
          className="send-btn"
          onClick={handleSend}
          disabled={!input.trim()}
        >
          ➤
        </button>
      </div>
    </div>
  );
};

export default ChatWindow;