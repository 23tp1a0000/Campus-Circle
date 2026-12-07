import { Routes, Route } from 'react-router-dom';
import MainLayout from '../layout/MainLayout';
import AuthLayout from '../layout/AuthLayout';
import ProtectedRoute from '../layout/ProtectedRoute';

import Welcome from '../pages/Welcome';
import Login from '../pages/Login';
import Signup from '../pages/Signup';
import OTPVerification from '../pages/OTPVerification';
import AccountCreation from '../pages/AccountCreation';
import CollegeVerification from '../pages/CollegeVerification';
import CreatePassword from '../pages/CreatePassword';
import RegistrationSuccess from '../pages/RegistrationSuccess';
import ForgotPassword from '../pages/ForgotPassword';
import ForgotPasswordOTP from '../pages/ForgotPasswordOTP';
import NewPassword from '../pages/NewPassword';
import About from '../pages/About';
import Help from '../pages/Help';
import Contact from '../pages/Contact';
import ReportIssue from '../pages/ReportIssue';
import Privacy from '../pages/Privacy';
import Terms from '../pages/Terms';
import SafetyCenter from '../pages/Safety';
import ShellSafety from '../pages/Safety/ShellSafety';

import Marketplace from '../pages/Marketplace';
import Search from '../pages/Search';
import ListingDetails from '../pages/ListingDetails';
import CreateListing from '../pages/CreateListing';
import EditListing from '../pages/EditListing';
import MyListings from '../pages/MyListings';
import Favorites from '../pages/Favorites';
import Chat from '../pages/Chat';
import Profile from '../pages/Profile';
import ProfileVerification from '../pages/Profile/Verification';
import SellerProfile from '../pages/SellerProfile';
import Reports from '../pages/Reports';
import Notifications from '../pages/Notifications';
import Settings from '../pages/Settings';
import Dashboard from '../pages/Dashboard';

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/" element={<Welcome />} />
        <Route path="/login" element={<Login />} />

        {/* Registration: mobile -> OTP -> student details -> college ID -> password */}
        <Route path="/signup" element={<Signup />} />
        <Route path="/verify-otp" element={<OTPVerification />} />
        <Route path="/account-setup" element={<AccountCreation />} />
        <Route path="/college-verification" element={<CollegeVerification />} />
        <Route path="/create-password" element={<CreatePassword />} />
        <Route path="/registration-success" element={<RegistrationSuccess />} />

        {/* Forgot password: mobile -> OTP -> new password */}
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/forgot-password/verify-otp" element={<ForgotPasswordOTP />} />
        <Route path="/forgot-password/new-password" element={<NewPassword />} />

        {/* Footer / informational pages */}
        <Route path="/about" element={<About />} />
        <Route path="/help" element={<Help />} />
        <Route path="/safety" element={<SafetyCenter />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/report-an-issue" element={<ReportIssue />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
      </Route>

      <Route element={<MainLayout />}>
        <Route path="/marketplace" element={<Marketplace />} />
        <Route path="/search" element={<Search />} />
        <Route path="/listings/:id" element={<ListingDetails />} />
        <Route path="/users/:id" element={<SellerProfile />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/sell" element={<CreateListing />} />
          <Route path="/listings/:id/edit" element={<EditListing />} />
          <Route path="/my-listings" element={<MyListings />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/messages" element={<Chat />} />
          <Route path="/messages/:conversationId" element={<Chat />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/verification" element={<ProfileVerification />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/safety-center" element={<ShellSafety />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/listings/:id/report" element={<Reports />} />
        </Route>
      </Route>
    </Routes>
  );
}
