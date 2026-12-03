import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const authHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const fetchAdminOverview = async () => {
  const { data } = await axios.get(`${API_BASE}/admin/overview`, { headers: authHeaders() });
  return data;
};

// Buses
export const fetchAdminBuses = async (params = {}) => {
  const { data } = await axios.get(`${API_BASE}/admin/buses`, { params, headers: authHeaders() });
  return data;
};

export const fetchAdminBusDetails = async (id) => {
  const { data } = await axios.get(`${API_BASE}/admin/buses/${id}`, { headers: authHeaders() });
  return data;
};

export const createAdminBus = async (payload) => {
  const { data } = await axios.post(`${API_BASE}/admin/buses`, payload, { headers: authHeaders() });
  return data;
};

export const updateAdminBus = async (id, payload) => {
  const { data } = await axios.put(`${API_BASE}/admin/buses/${id}`, payload, { headers: authHeaders() });
  return data;
};

export const toggleAdminBusStatus = async (id, isActive) => {
  const { data } = await axios.patch(
    `${API_BASE}/admin/buses/${id}/status`,
    { isActive },
    { headers: authHeaders() }
  );
  return data;
};

export const deleteAdminBus = async (id) => {
  const { data } = await axios.delete(`${API_BASE}/admin/buses/${id}`, { headers: authHeaders() });
  return data;
};

// Routes
export const fetchAdminRoutes = async (params = {}) => {
  const { data } = await axios.get(`${API_BASE}/admin/routes`, { params, headers: authHeaders() });
  return data;
};

export const createAdminRoute = async (payload) => {
  const { data } = await axios.post(`${API_BASE}/admin/routes`, payload, { headers: authHeaders() });
  return data;
};

export const updateAdminRoute = async (id, payload) => {
  const { data } = await axios.put(`${API_BASE}/admin/routes/${id}`, payload, { headers: authHeaders() });
  return data;
};

export const toggleAdminRouteStatus = async (id, isActive) => {
  const { data } = await axios.patch(
    `${API_BASE}/admin/routes/${id}/status`,
    { isActive },
    { headers: authHeaders() }
  );
  return data;
};

export const deleteAdminRoute = async (id) => {
  const { data } = await axios.delete(`${API_BASE}/admin/routes/${id}`, { headers: authHeaders() });
  return data;
};

// Drivers
export const fetchAdminDrivers = async (params = {}) => {
  const { data } = await axios.get(`${API_BASE}/admin/drivers`, { params, headers: authHeaders() });
  return data;
};

export const createAdminDriver = async (payload) => {
  const { data } = await axios.post(`${API_BASE}/admin/drivers`, payload, { headers: authHeaders() });
  return data;
};

export const updateAdminDriver = async (id, payload) => {
  const { data } = await axios.put(`${API_BASE}/admin/drivers/${id}`, payload, { headers: authHeaders() });
  return data;
};

export const toggleAdminDriverStatus = async (id, isActive) => {
  const { data } = await axios.patch(
    `${API_BASE}/admin/drivers/${id}/status`,
    { isActive },
    { headers: authHeaders() }
  );
  return data;
};

export const deleteAdminDriver = async (id) => {
  const { data } = await axios.delete(`${API_BASE}/admin/drivers/${id}`, { headers: authHeaders() });
  return data;
};

// Bookings
export const fetchAdminBookings = async (params = {}) => {
  const { data } = await axios.get(`${API_BASE}/admin/bookings`, { params, headers: authHeaders() });
  return data;
};

export const fetchAdminBookingDetails = async (id) => {
  const { data } = await axios.get(`${API_BASE}/admin/bookings/${id}`, { headers: authHeaders() });
  return data;
};

export const cancelAdminBooking = async (id) => {
  const { data } = await axios.patch(`${API_BASE}/admin/bookings/${id}/cancel`, {}, { headers: authHeaders() });
  return data;
};

// Passengers
export const fetchAdminPassengers = async (params = {}) => {
  const { data } = await axios.get(`${API_BASE}/admin/passengers`, { params, headers: authHeaders() });
  return data;
};

export const fetchAdminPassengerDetails = async (id) => {
  const { data } = await axios.get(`${API_BASE}/admin/passengers/${id}`, { headers: authHeaders() });
  return data;
};

export const toggleAdminPassengerStatus = async (id, isActive) => {
  const { data } = await axios.patch(
    `${API_BASE}/admin/passengers/${id}/status`,
    { isActive },
    { headers: authHeaders() }
  );
  return data;
};

// Payments
export const fetchAdminPayments = async (params = {}) => {
  const { data } = await axios.get(`${API_BASE}/admin/payments`, { params, headers: authHeaders() });
  return data;
};

export const fetchAdminPaymentDetails = async (bookingId) => {
  const { data } = await axios.get(`${API_BASE}/admin/payments/${bookingId}`, { headers: authHeaders() });
  return data;
};

// Reports & CSV Export
export const fetchAdminReports = async (params = {}) => {
  const { data } = await axios.get(`${API_BASE}/admin/reports`, { params, headers: authHeaders() });
  return data;
};

export const downloadAdminReportCsv = async (params = {}) => {
  const response = await axios.get(`${API_BASE}/admin/reports/export`, {
    params,
    headers: authHeaders(),
    responseType: 'blob',
  });
  const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', `rideroute_${params.type || 'bookings'}_report.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
};

// Notifications & Settings
export const fetchAdminNotifications = async () => {
  const { data } = await axios.get(`${API_BASE}/admin/notifications`, { headers: authHeaders() });
  return data;
};

export const markAdminNotificationsRead = async (keys) => {
  const { data } = await axios.patch(
    `${API_BASE}/admin/notifications/read`,
    { keys },
    { headers: authHeaders() }
  );
  return data;
};

export const fetchAdminSettings = async () => {
  const { data } = await axios.get(`${API_BASE}/admin/settings`, { headers: authHeaders() });
  return data;
};

export const updateAdminSettings = async (payload) => {
  const { data } = await axios.put(`${API_BASE}/admin/settings`, payload, { headers: authHeaders() });
  return data;
};
