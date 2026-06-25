import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router";
import { AuthProvider } from "@/react-app/auth";
import HomePage from "@/react-app/pages/Home";
import AuthCallbackPage from "@/react-app/pages/AuthCallback";
import DashboardPage from "@/react-app/pages/Dashboard";
import RequestDetailPage from "@/react-app/pages/RequestDetail";
import NewRequestPage from "@/react-app/pages/NewRequest";
import ProfilePage from "@/react-app/pages/Profile";
import AdminLoginPage from "@/react-app/pages/admin/AdminLogin";
import AdminDashboardPage from "@/react-app/pages/admin/AdminDashboard";
import AdminRequestDetailPage from "@/react-app/pages/admin/AdminRequestDetail";
import AdminUsersPage from "@/react-app/pages/admin/AdminUsers";
import AdminCouponsPage from "@/react-app/pages/admin/AdminCoupons";
import SubscriptionBlockedPage from "@/react-app/pages/SubscriptionBlocked";
import AboutUsPage from "@/react-app/pages/AboutUs";
import PrivacyPolicyPage from "@/react-app/pages/PrivacyPolicy";
import TermsOfServicePage from "@/react-app/pages/TermsOfService";

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/requests/new" element={<NewRequestPage />} />
          <Route path="/requests/:id" element={<RequestDetailPage />} />
          <Route path="/subscription-blocked" element={<SubscriptionBlockedPage />} />
          <Route path="/admin" element={<Navigate to="/admin/login" replace />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
          <Route path="/admin/coupons" element={<AdminCouponsPage />} />
          <Route path="/admin/requests/:id" element={<AdminRequestDetailPage />} />
          <Route path="/about" element={<AboutUsPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsOfServicePage />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
