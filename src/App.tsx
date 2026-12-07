import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastContainer } from './components/ToastContainer';
import { UserRole } from './data/types';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LoginPage } from './pages/auth/LoginPage';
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
import { ProcurementProvider, useProcurement } from './services/ProcurementContext';

const ProtectedRoleRoute: React.FC<{ role: UserRole; children: React.ReactNode }> = ({
  role,
  children,
}) => {
  const { user } = useProcurement();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== role) {
    return <Navigate to={user.role === 'buyer' ? '/buyer/overview' : '/vendor/overview'} replace />;
  }
  return <>{children}</>;
};

const RootRedirect: React.FC = () => {
  const { user } = useProcurement();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'buyer' ? '/buyer/overview' : '/vendor/overview'} replace />;
};

export default function App() {
  return (
    <ProcurementProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Buyer Portal Routes */}
          <Route
            path="/buyer"
            element={
              <ProtectedRoleRoute role="buyer">
                <DashboardLayout role="buyer" />
              </ProtectedRoleRoute>
            }
          >
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="overview" element={<BuyerOverviewPage />} />
            <Route path="vendors" element={<VendorManagementPage />} />
            <Route path="purchase-orders" element={<PurchaseOrderManagementPage />} />
            <Route path="deliveries" element={<DeliveryTrackingPage />} />
            <Route path="goods-receipt" element={<GoodsReceiptPage />} />
            <Route path="performance" element={<VendorPerformancePage />} />
            <Route path="invoices" element={<InvoiceManagementPage />} />
            <Route path="payments" element={<PaymentManagementPage />} />
            <Route path="analytics" element={<ReportsAnalyticsPage />} />
          </Route>

          {/* Vendor Portal Routes */}
          <Route
            path="/vendor"
            element={
              <ProtectedRoleRoute role="vendor">
                <DashboardLayout role="vendor" />
              </ProtectedRoleRoute>
            }
          >
            <Route index element={<Navigate to="overview" replace />} />
            <Route path="overview" element={<VendorOverviewPage />} />
            <Route path="profile" element={<VendorProfilePage />} />
            <Route path="purchase-orders" element={<VendorPurchaseOrdersPage />} />
            <Route path="order-response" element={<VendorOrderResponsePage />} />
            <Route path="deliveries" element={<VendorDeliveryUpdatesPage />} />
            <Route path="invoice-submit" element={<VendorInvoiceSubmissionPage />} />
            <Route path="invoices" element={<VendorInvoiceHistoryPage />} />
            <Route path="payments" element={<VendorPaymentTrackingPage />} />
            <Route path="performance" element={<VendorPerformanceOverviewPage />} />
          </Route>

          <Route path="*" element={<RootRedirect />} />
        </Routes>
      </BrowserRouter>
      <ToastContainer />
    </ProcurementProvider>
  );
}
