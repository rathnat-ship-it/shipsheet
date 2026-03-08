import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { MainLayout } from "@/components/MainLayout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import { LandingPage } from "@/pages/LandingPage";
import { AuthPage } from "@/pages/AuthPage";
import { UserDashboardPage } from "@/pages/UserDashboardPage";
import { QuickDeliveryPage } from "@/pages/QuickDeliveryPage";
import { ProfilePage } from "@/pages/dashboard/ProfilePage";
import { AnalyticsPage } from "@/pages/dashboard/AnalyticsPage";
import { HistoryPage } from "@/pages/dashboard/HistoryPage";
import { BusinessInsightsDashboard } from "@/components/BusinessInsightsDashboard";
import { SmartAddressAutocorrectionPage } from "@/pages/user-dashboard/SmartAddressAutocorrectionPage";
import { AddressClusteringGeoGroupingPage } from "@/pages/user-dashboard/AddressClusteringGeoGroupingPage";
import { RouteOptimizationPage } from "@/pages/user-dashboard/RouteOptimizationPage";
import { NotFoundPage } from "@/pages/NotFoundPage";

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <TooltipProvider>
            <Routes>
              <Route element={<MainLayout />}>
                <Route index element={<LandingPage />} />
                <Route path="auth" element={<AuthPage />} />
                <Route
                  path="user-dashboard"
                  element={
                    <ProtectedRoute>
                      <UserDashboardPage />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<BusinessInsightsDashboard />} />
                  <Route path="quick-delivery" element={<QuickDeliveryPage />} />
                  <Route path="smart-address-autocorrection" element={<SmartAddressAutocorrectionPage />} />
                  <Route path="address-clustering" element={<AddressClusteringGeoGroupingPage />} />
                  <Route path="route-optimization" element={<RouteOptimizationPage />} />
                  <Route path="profile" element={<ProfilePage />} />
                  <Route path="analytics" element={<AnalyticsPage />} />
                  <Route path="history" element={<HistoryPage />} />
                </Route>
                <Route path="not-found" element={<NotFoundPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/not-found" replace />} />
            </Routes>
            <Toaster />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
