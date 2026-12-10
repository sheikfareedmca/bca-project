import { Routes, Route, Navigate } from 'react-router-dom';

import PublicLayout from './layouts/PublicLayout.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import ScrollToTop from './components/ScrollToTop.jsx';

import Home from './pages/public/Home.jsx';
import About from './pages/public/About.jsx';
import Cars from './pages/public/Cars.jsx';
import CarDetails from './pages/public/CarDetails.jsx';
import BuyCars from './pages/public/BuyCars.jsx';
import BuyCarDetails from './pages/public/BuyCarDetails.jsx';
import Showrooms from './pages/public/Showrooms.jsx';
import UpcomingCars from './pages/public/UpcomingCars.jsx';
import Contact from './pages/public/Contact.jsx';
import FAQ from './pages/public/FAQ.jsx';
import Login from './pages/public/Login.jsx';
import Register from './pages/public/Register.jsx';
import ForgotPassword from './pages/public/ForgotPassword.jsx';
import ResetPassword from './pages/public/ResetPassword.jsx';
import NotFound from './pages/public/NotFound.jsx';

import BookCar from './pages/user/BookCar.jsx';
import UserDashboard from './pages/user/UserDashboard.jsx';
import MyBookings from './pages/user/MyBookings.jsx';
import BookingDetails from './pages/user/BookingDetails.jsx';
import MyPreBookings from './pages/user/MyPreBookings.jsx';
import MyPurchases from './pages/user/MyPurchases.jsx';
import Notifications from './pages/user/Notifications.jsx';
import Profile from './pages/user/Profile.jsx';

import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import ManageBrands from './pages/admin/ManageBrands.jsx';
import ManageCars from './pages/admin/ManageCars.jsx';
import CarForm from './pages/admin/CarForm.jsx';
import ManageVariants from './pages/admin/ManageVariants.jsx';
import ManageUpcoming from './pages/admin/ManageUpcoming.jsx';
import ManagePreBookings from './pages/admin/ManagePreBookings.jsx';
import ManageBookings from './pages/admin/ManageBookings.jsx';
import ManageCarOrders from './pages/admin/ManageCarOrders.jsx';
import ManageCustomers from './pages/admin/ManageCustomers.jsx';
import MyShowroom from './pages/admin/MyShowroom.jsx';
import AdminReports from './pages/admin/AdminReports.jsx';

import SuperAdminDashboard from './pages/superadmin/SuperAdminDashboard.jsx';
import ManageUsers from './pages/superadmin/ManageUsers.jsx';
import ManageAdmins from './pages/superadmin/ManageAdmins.jsx';
import ManageShowrooms from './pages/superadmin/ManageShowrooms.jsx';
import ManagePayments from './pages/superadmin/ManagePayments.jsx';
import ActivityLogs from './pages/superadmin/ActivityLogs.jsx';
import SystemSettings from './pages/superadmin/SystemSettings.jsx';

const AdminArea = ({ roles }) => (
  <ProtectedRoute roles={roles}>
    <DashboardLayout />
  </ProtectedRoute>
);

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/cars" element={<Cars />} />
          <Route path="/cars/:id" element={<CarDetails />} />
          <Route path="/buy" element={<BuyCars />} />
          <Route path="/buy/:id" element={<BuyCarDetails />} />
          <Route path="/showrooms" element={<Showrooms />} />
          <Route path="/upcoming-cars" element={<UpcomingCars />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/login" element={<Login role="user" />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/admin/login" element={<Login role="admin" />} />
          <Route path="/superadmin/login" element={<Login role="superadmin" />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route element={<AdminArea roles={['user']} />}>
          <Route path="/user" element={<UserDashboard />} />
          <Route path="/user/bookings" element={<MyBookings />} />
          <Route path="/user/bookings/:id" element={<BookingDetails />} />
          <Route path="/user/pre-bookings" element={<MyPreBookings />} />
          <Route path="/user/purchases" element={<MyPurchases />} />
          <Route path="/user/notifications" element={<Notifications />} />
          <Route path="/user/profile" element={<Profile />} />
        </Route>

        <Route element={<AdminArea roles={['user']} />}>
          <Route path="/cars/:id/book" element={<BookCar />} />
        </Route>

        <Route element={<AdminArea roles={['admin', 'superadmin']} />}>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/brands" element={<ManageBrands />} />
          <Route path="/admin/cars" element={<ManageCars />} />
          <Route path="/admin/cars/new" element={<CarForm />} />
          <Route path="/admin/cars/:id/edit" element={<CarForm />} />
          <Route path="/admin/variants" element={<ManageVariants />} />
          <Route path="/admin/upcoming-cars" element={<ManageUpcoming />} />
          <Route path="/admin/pre-bookings" element={<ManagePreBookings />} />
          <Route path="/admin/bookings" element={<ManageBookings />} />
          <Route path="/admin/orders" element={<ManageCarOrders />} />
          <Route path="/admin/customers" element={<ManageCustomers />} />
          <Route path="/admin/reports" element={<AdminReports />} />
          <Route path="/admin/showroom" element={<MyShowroom />} />
        </Route>

        <Route element={<AdminArea roles={['superadmin']} />}>
          <Route path="/superadmin" element={<SuperAdminDashboard />} />
          <Route path="/superadmin/users" element={<ManageUsers />} />
          <Route path="/superadmin/admins" element={<ManageAdmins />} />
          <Route path="/superadmin/showrooms" element={<ManageShowrooms />} />
          <Route path="/superadmin/payments" element={<ManagePayments />} />
          <Route path="/superadmin/reports" element={<AdminReports superAdmin />} />
          <Route path="/superadmin/activity-logs" element={<ActivityLogs />} />
          <Route path="/superadmin/settings" element={<SystemSettings />} />
          <Route path="/superadmin/cars" element={<ManageCars />} />
          <Route path="/superadmin/upcoming-cars" element={<ManageUpcoming />} />
          <Route path="/superadmin/bookings" element={<ManageBookings />} />
          <Route path="/superadmin/orders" element={<ManageCarOrders />} />
        </Route>

        <Route path="/dashboard" element={<Navigate to="/user" replace />} />
      </Routes>
    </>
  );
}
