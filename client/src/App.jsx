import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import Home from './pages/Home';
import HostelDetail from './pages/HostelDetail';
import { Login, Signup, ForgotPassword, ResetPassword } from './pages/Auth';
import NotFound from './pages/NotFound';
import StudentOverview from './pages/student/Overview';
import Announcements from './pages/student/Announcements';
import MyBookings from './pages/student/MyBookings';
import Saved from './pages/student/Saved';
import { ProfilePage, SettingsPage } from './pages/Account';
import AdminOverview from './pages/admin/Overview';
import Students from './pages/admin/Students';
import Users from './pages/admin/Users';
import Posts from './pages/admin/Posts';
import Hostels from './pages/admin/Hostels';
import Bookings from './pages/admin/Bookings';

const studentNav = [
  { to: '/student', label: 'Overview', icon: 'grid', end: true },
  { to: '/student/announcements', label: 'Announcements', icon: 'bell' },
  { to: '/student/bookings', label: 'My bookings', icon: 'cal' },
  { to: '/student/saved', label: 'Saved hostels', icon: 'heart' },
  { to: '/student/profile', label: 'Profile', icon: 'user' },
  { to: '/student/settings', label: 'Settings', icon: 'cog' },
];
const adminNav = [
  { to: '/admin', label: 'Overview', icon: 'chart', end: true },
  { to: '/admin/students', label: 'Students', icon: 'users' },
  { to: '/admin/users', label: 'Users & roles', icon: 'key' },
  { to: '/admin/posts', label: 'Posts', icon: 'msg' },
  { to: '/admin/hostels', label: 'Hostels', icon: 'bldg' },
  { to: '/admin/bookings', label: 'Booking requests', icon: 'cal' },
  { to: '/admin/profile', label: 'Profile', icon: 'user' },
  { to: '/admin/settings', label: 'Settings', icon: 'cog' },
];

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/hostels/:id" element={<HostelDetail />} />
      </Route>

      <Route path="/login" element={<ProtectedRoute guestOnly><Login /></ProtectedRoute>} />
      <Route path="/signup" element={<ProtectedRoute guestOnly><Signup /></ProtectedRoute>} />
      <Route path="/forgot-password" element={<ProtectedRoute guestOnly><ForgotPassword /></ProtectedRoute>} />
      <Route path="/reset-password/:token" element={<ProtectedRoute guestOnly><ResetPassword /></ProtectedRoute>} />

      <Route path="/student" element={<ProtectedRoute role="student"><DashboardLayout variant="student" nav={studentNav} /></ProtectedRoute>}>
        <Route index element={<StudentOverview />} />
        <Route path="announcements" element={<Announcements />} />
        <Route path="bookings" element={<MyBookings />} />
        <Route path="saved" element={<Saved />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="/admin" element={<ProtectedRoute role="admin"><DashboardLayout variant="admin" nav={adminNav} /></ProtectedRoute>}>
        <Route index element={<AdminOverview />} />
        <Route path="students" element={<Students />} />
        <Route path="users" element={<Users />} />
        <Route path="posts" element={<Posts />} />
        <Route path="hostels" element={<Hostels />} />
        <Route path="bookings" element={<Bookings />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="/home" element={<Navigate to="/" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
