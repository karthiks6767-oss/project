import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoleRoute } from './components/ProtectedRoute';
import { ToastContainer } from './components/ToastContainer';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LoginPage } from './pages/auth/LoginPage';
import { UnauthorizedPage } from './pages/auth/UnauthorizedPage';
import { BuyerOverviewPage } from './pages/buyer/BuyerOverviewPage';
import { DeliveryTrackingPage } from './pages/buyer/DeliveryTrackingPage';
import { GoodsReceiptPage } from './pages/buyer/GoodsReceiptPage';
import { InvoiceManagementPage } from './pages/buyer/InvoiceManagementPage';
import { PaymentManagementPage } from './pages/buyer/PaymentManagementPage';
import { PurchaseOrderManagementPage } from './pages/buyer/PurchaseOrderManagementPage';
import { ReportsAnalyticsPage } from './pages/buyer/ReportsAnalyticsPage';
import { VendorManagementPage } from './pages/buyer/VendorManagementPage';
import { VendorPerformancePage } from './pages/buyer/VendorPerformancePage';
import { VendorDeliveryUpdatesPage } from './pages/vendor/VendorDeliveryUpdatesPage';
import { VendorInvoiceHistoryPage } from './pages/vendor/VendorInvoiceHistoryPage';
import { VendorInvoiceSubmissionPage } from './pages/vendor/VendorInvoiceSubmissionPage';
import { VendorOrderResponsePage } from './pages/vendor/VendorOrderResponsePage';
import { VendorOverviewPage } from './pages/vendor/VendorOverviewPage';
import { VendorPaymentTrackingPage } from './pages/vendor/VendorPaymentTrackingPage';
import { VendorPerformanceOverviewPage } from './pages/vendor/VendorPerformanceOverviewPage';
import { VendorProfilePage } from './pages/vendor/VendorProfilePage';
import { VendorPurchaseOrdersPage } from './pages/vendor/VendorPurchaseOrdersPage';
import { VendorComparisonPage } from './pages/vendor/VendorComparisonPage';
import { ProcurementProvider, useProcurement } from './services/ProcurementContext';

const RootRedirect: React.FC = () => {
  const { user, isAuthenticated } = useProcurement();
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'buyer' ? '/buyer/overview' : '/vendor/overview'} replace />;
};

export default function App() {
  return (
    <ProcurementProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          {/* Protected Buyer Portal Routes */}
          <Route
            path="/buyer"
            element={
              <ProtectedRoleRoute role="buyer">
                <DashboardLayout role="buyer" />
              </ProtectedRoleRoute>
            }
          >
            <Route index element={<Navigate to="overview" replace />} />
            <Route
              path="overview"
              element={
                <ProtectedRoleRoute role="buyer" requiredPermission="buyer:overview:view">
                  <BuyerOverviewPage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="vendors"
              element={
                <ProtectedRoleRoute role="buyer" requiredPermission="buyer:vendors:manage">
                  <VendorManagementPage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="purchase-orders"
              element={
                <ProtectedRoleRoute role="buyer" requiredPermission="buyer:po:create">
                  <PurchaseOrderManagementPage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="deliveries"
              element={
                <ProtectedRoleRoute role="buyer" requiredPermission="buyer:deliveries:view">
                  <DeliveryTrackingPage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="goods-receipt"
              element={
                <ProtectedRoleRoute role="buyer" requiredPermission="buyer:grn:inspect">
                  <GoodsReceiptPage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="performance"
              element={
                <ProtectedRoleRoute role="buyer" requiredPermission="buyer:performance:view">
                  <VendorPerformancePage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="vendor-comparison"
              element={
                <ProtectedRoleRoute role="buyer" requiredPermission="buyer:performance:view">
                  <VendorComparisonPage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="invoices"
              element={
                <ProtectedRoleRoute role="buyer" requiredPermission="buyer:invoices:review">
                  <InvoiceManagementPage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="payments"
              element={
                <ProtectedRoleRoute role="buyer" requiredPermission="buyer:payments:release">
                  <PaymentManagementPage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="analytics"
              element={
                <ProtectedRoleRoute role="buyer" requiredPermission="buyer:analytics:view">
                  <ReportsAnalyticsPage />
                </ProtectedRoleRoute>
              }
            />
          </Route>

          {/* Protected Vendor Portal Routes */}
          <Route
            path="/vendor"
            element={
              <ProtectedRoleRoute role="vendor">
                <DashboardLayout role="vendor" />
              </ProtectedRoleRoute>
            }
          >
            <Route index element={<Navigate to="overview" replace />} />
            <Route
              path="overview"
              element={
                <ProtectedRoleRoute role="vendor" requiredPermission="vendor:overview:view">
                  <VendorOverviewPage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="profile"
              element={
                <ProtectedRoleRoute role="vendor" requiredPermission="vendor:profile:edit">
                  <VendorProfilePage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="purchase-orders"
              element={
                <ProtectedRoleRoute role="vendor" requiredPermission="vendor:po:view">
                  <VendorPurchaseOrdersPage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="order-response"
              element={
                <ProtectedRoleRoute role="vendor" requiredPermission="vendor:po:respond">
                  <VendorOrderResponsePage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="deliveries"
              element={
                <ProtectedRoleRoute role="vendor" requiredPermission="vendor:deliveries:update">
                  <VendorDeliveryUpdatesPage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="invoice-submit"
              element={
                <ProtectedRoleRoute role="vendor" requiredPermission="vendor:invoices:submit">
                  <VendorInvoiceSubmissionPage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="invoices"
              element={
                <ProtectedRoleRoute role="vendor" requiredPermission="vendor:invoices:view">
                  <VendorInvoiceHistoryPage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="payments"
              element={
                <ProtectedRoleRoute role="vendor" requiredPermission="vendor:payments:view">
                  <VendorPaymentTrackingPage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="performance"
              element={
                <ProtectedRoleRoute role="vendor" requiredPermission="vendor:performance:view">
                  <VendorPerformanceOverviewPage />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="comparison"
              element={
                <ProtectedRoleRoute role="vendor" requiredPermission="vendor:performance:view">
                  <VendorComparisonPage />
                </ProtectedRoleRoute>
              }
            />
          </Route>

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
      <ToastContainer />
    </ProcurementProvider>
  );
}
