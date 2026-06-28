import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { roomAPI } from "../utils/api";
import { formatDistanceToNow } from "date-fns";
import "./Sidebar.css";

const Sidebar = ({ rooms, selectedRoom, onSelectRoom, onRoomsUpdate }) => {
  const { user, logout } = useAuth();
  const { isOnline } = useSocket();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupMembers, setGroupMembers] = useState([]);

  // Search users
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await roomAPI.searchUsers(searchQuery);
        setSearchResults(res.data);
      } finally {
        setSearching(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const startPrivateChat = async (userId) => {
    try {
      const res = await roomAPI.createPrivate(userId);
      onRoomsUpdate(res.data);
      onSelectRoom(res.data);
      setSearchQuery("");
      setSearchResults([]);
    } catch (err) {
      console.error(err);
    }
  };

  const createGroup = async () => {
    if (!groupName.trim() || groupMembers.length === 0) return;
    try {
      const res = await roomAPI.createGroup({
        name: groupName,
        members: groupMembers.map((m) => m._id),
      });
      onRoomsUpdate(res.data);
      onSelectRoom(res.data);
      setShowNewGroup(false);
      setGroupName("");
      setGroupMembers([]);
    } catch (err) {
      console.error(err);
    }
  };

  const getRoomName = useCallback(
    (room) => {
      if (room.type === "group") return room.name;
      const other = room.members?.find((m) => m._id !== user?._id);
      return other?.username || "Unknown";
    },
    [user]
  );

  const getRoomAvatar = useCallback(
    (room) => {
      if (room.type === "group") return room.avatar;
      const other = room.members?.find((m) => m._id !== user?._id);
      return other?.avatar;
    },
    [user]
  );

  const getOtherUser = useCallback(
    (room) => {
      if (room.type === "group") return null;
      return room.members?.find((m) => m._id !== user?._id);
    },
    [user]
  );

  return (
    <div className="sidebar">
      {/* Header */}
      <div className="sidebar-header">
        <div className="sidebar-user">
          <img src={user?.avatar} alt={user?.username} className="user-avatar" />
          <div className="user-info">
            <span className="user-name">{user?.username}</span>
            <span className="user-status online">● Online</span>
          </div>
        </div>
        <div className="sidebar-actions">
          <button
            className="icon-btn"
            title="New Group"
            onClick={() => setShowNewGroup(!showNewGroup)}
          >
            👥
          </button>
          <button className="icon-btn" title="Logout" onClick={logout}>
            🚪
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="search-bar">
        <input
          type="text"
          placeholder="🔍 Search users..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Search Results */}
      {searchQuery && (
        <div className="search-results">
          {searching && <div className="search-hint">Searching...</div>}
          {!searching && searchResults.length === 0 && (
            <div className="search-hint">No users found</div>
          )}
          {searchResults.map((u) => (
            <div
              key={u._id}
              className="search-result-item"
              onClick={() => startPrivateChat(u._id)}
            >
              <img src={u.avatar} alt={u.username} className="avatar-sm" />
              <div>
                <div className="result-name">{u.username}</div>
                <div className="result-email">{u.email}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Group Panel */}
      {showNewGroup && (
        <div className="new-group-panel">
          <h4>New Group Chat</h4>
          <input
            type="text"
            placeholder="Group name"
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            className="group-input"
          />
          <div className="group-members-label">
            Members added: {groupMembers.length}
            {groupMembers.map((m) => (
              <span key={m._id} className="member-tag">
                {m.username}{" "}
                <span
                  onClick={() =>
                    setGroupMembers((prev) => prev.filter((x) => x._id !== m._id))
                  }
                >
                  ×
                </span>
              </span>
            ))}
          </div>
          <button className="create-group-btn" onClick={createGroup}>
            Create Group
          </button>
        </div>
      )}

      {/* Room List */}
      <div className="room-list">
        <div className="room-list-label">Messages</div>
        {rooms.length === 0 && (
          <div className="empty-rooms">
            Search for a user above to start chatting!
          </div>
        )}
        {rooms.map((room) => {
          const otherUser = getOtherUser(room);
          const online = otherUser ? isOnline(otherUser._id) : false;
          const isSelected = selectedRoom?._id === room._id;

          return (
            <div
              key={room._id}
              className={`room-item ${isSelected ? "selected" : ""}`}
              onClick={() => onSelectRoom(room)}
            >
              <div className="room-avatar-wrap">
                <img
                  src={getRoomAvatar(room)}
                  alt={getRoomName(room)}
                  className="avatar-md"
                />
                {room.type === "private" && (
                  <span className={`status-dot ${online ? "online" : "offline"}`} />
                )}
              </div>
              <div className="room-info">
                <div className="room-top">
                  <span className="room-name">{getRoomName(room)}</span>
                  {room.lastMessage?.createdAt && (
                    <span className="room-time">
                      {formatDistanceToNow(new Date(room.lastMessage.createdAt), {
                        addSuffix: false,
                      })}
                    </span>
                  )}
                </div>
                <div className="room-last-msg">
                  {room.lastMessage?.content
                    ? `${room.lastMessage.sender?.username}: ${room.lastMessage.content}`.slice(0, 40) + "..."
                    : "No messages yet"}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Sidebar;
