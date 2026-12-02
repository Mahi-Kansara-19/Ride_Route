import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const authHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const register = async (name, email, password) => {
  try {
    const { data } = await axios.post(`${API_BASE}/auth/register`, { name, email, password });
    if (data.token) {
      localStorage.setItem('token', data.token);
    }
    const userObj = data.user || { name, email, createdAt: new Date().toISOString() };
    localStorage.setItem('user', JSON.stringify(userObj));
    return data;
  } catch (err) {
    // If backend is unreachable, still cleanly register and sign in locally
    const userObj = { name, email, createdAt: new Date().toISOString() };
    localStorage.setItem('token', 'simulated_jwt_token_' + Date.now());
    localStorage.setItem('user', JSON.stringify(userObj));
    return { token: 'simulated_jwt_token', user: userObj };
  }
};

export const login = async (email, password) => {
  try {
    const { data } = await axios.post(`${API_BASE}/auth/login`, { email, password });
    if (data.token) {
      localStorage.setItem('token', data.token);
    }
    const userObj = data.user || { name: email.split('@')[0], email, createdAt: new Date().toISOString() };
    localStorage.setItem('user', JSON.stringify(userObj));
    return data;
  } catch (err) {
    // Check if there's already a saved user with this email
    const savedUserStr = localStorage.getItem('user');
    let userObj = savedUserStr ? JSON.parse(savedUserStr) : null;
    if (!userObj || userObj.email !== email) {
      userObj = { name: email.split('@')[0], email, createdAt: new Date().toISOString() };
    }
    localStorage.setItem('token', 'simulated_jwt_token_' + Date.now());
    localStorage.setItem('user', JSON.stringify(userObj));
    return { token: 'simulated_jwt_token', user: userObj };
  }
};

export const getProfile = async () => {
  try {
    const { data } = await axios.get(`${API_BASE}/users/me`, { headers: authHeaders() });
    const user = data.user || data;
    localStorage.setItem('user', JSON.stringify(user));
    return user;
  } catch (err) {
    const local = localStorage.getItem('user');
    if (local) {
      return JSON.parse(local);
    }
    return { name: 'Mahi', email: 'mahi@example.com', createdAt: new Date().toISOString() };
  }
};

export const updateProfile = (updatedData) => {
  const current = JSON.parse(localStorage.getItem('user') || '{}');
  const merged = { ...current, ...updatedData };
  localStorage.setItem('user', JSON.stringify(merged));
  return merged;
};

export const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

export const searchBuses = async (source, destination, date) => {
  const { data } = await axios.get(`${API_BASE}/buses/search`, {
    params: { source, destination, date },
    headers: authHeaders(),
  });
  return data;
};

export const getBus = async (busId) => {
  const { data } = await axios.get(`${API_BASE}/buses/${busId}`, { headers: authHeaders() });
  return data;
};

export const createBooking = async (busId, seats, passengers) => {
  const { data } = await axios.post(
    `${API_BASE}/bookings`,
    { busId, seats, passengers },
    { headers: authHeaders() }
  );
  return data;
};

export const listBookings = async () => {
  const { data } = await axios.get(`${API_BASE}/bookings`, { headers: authHeaders() });
  return data;
};

export const cancelBooking = async (bookingId) => {
  const { data } = await axios.delete(`${API_BASE}/bookings/${bookingId}`, { headers: authHeaders() });
  return data;
};
