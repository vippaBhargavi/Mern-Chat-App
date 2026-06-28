import axios from "axios";

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL 
    ? `${process.env.REACT_APP_API_URL}/api` 
    : "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => API.post("/auth/register", data),
  login: (data) => API.post("/auth/login", data),
  getMe: () => API.get("/auth/me"),
};

export const roomAPI = {
  getRooms: () => API.get("/rooms"),
  searchUsers: (query) => API.get(`/rooms/users/search?query=${query}`),
  createPrivate: (userId) => API.post("/rooms/private", { userId }),
  createGroup: (data) => API.post("/rooms/group", data),
};

export const messageAPI = {
  getMessages: (roomId, page = 1) =>
    API.get(`/messages/${roomId}?page=${page}&limit=50`),
  sendMessage: (roomId, content) =>
    API.post(`/messages/${roomId}`, { content }),
  deleteMessage: (messageId) => API.delete(`/messages/${messageId}`),
};

export default API;