import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/common/Layout';
import Home from './pages/Home';
import About from './pages/About';
import Contact from './pages/Contact';
import Profile from './pages/Profile';
import Search from './components/bus/Search';
import Register from './components/auth/Register';
import Login from './components/auth/Login';
import Dashboard from './components/dashboard/Dashboard';
import BookingWizard from './components/booking/BookingWizard';
import Ticket from './components/booking/Ticket';
import AdminLogin from './components/admin/AdminLogin';
import AdminLayout from './components/admin/AdminLayout';
import AdminOverview from './components/admin/AdminOverview';
import AdminBuses from './components/admin/AdminBuses';
import AdminBusDetail from './components/admin/AdminBusDetail';
import AdminRoutes from './components/admin/AdminRoutes';
import AdminDrivers from './components/admin/AdminDrivers';
import AdminBookings from './components/admin/AdminBookings';
import AdminPassengers from './components/admin/AdminPassengers';
import AdminPayments from './components/admin/AdminPayments';
import AdminReports from './components/admin/AdminReports';
import AdminNotifications from './components/admin/AdminNotifications';
import AdminSettings from './components/admin/AdminSettings';

function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<Search />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/booking/:busId" element={<BookingWizard />} />
          <Route path="/ticket/:bookingId" element={<Ticket />} />
        </Route>

        {/* Admin Panel Routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminOverview />} />
          <Route path="buses" element={<AdminBuses />} />
          <Route path="buses/:id" element={<AdminBusDetail />} />
          <Route path="routes" element={<AdminRoutes />} />
          <Route path="drivers" element={<AdminDrivers />} />
          <Route path="bookings" element={<AdminBookings />} />
          <Route path="passengers" element={<AdminPassengers />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="notifications" element={<AdminNotifications />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
