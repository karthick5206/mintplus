import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './components/DashboardLayout';
import LoginPage from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import OrdersPage from './pages/OrdersPage';
import ProductsPage from './pages/ProductsPage';
import CategoriesPage from './pages/CategoriesPage';
import CustomersPage from './pages/CustomersPage';
import CouponsPage from './pages/CouponsPage';
import BannersPage from './pages/BannersPage';
import VendorsPage from './pages/VendorsPage';
import SuppliersPage from './pages/SuppliersPage';
import PurchaseOrdersPage from './pages/PurchaseOrdersPage';
import ReturnsPage from './pages/ReturnsPage';
import ReportsPage from './pages/ReportsPage';
import InvoicesPage from './pages/InvoicesPage';
import ReviewsPage from './pages/ReviewsPage';
import {
  SellerAuthProvider,
  SellerForgotPasswordPage,
  SellerLoginPage,
  SellerProtected,
  SellerResetPasswordPage,
} from './pages/seller/SellerAuth';
import SellerLayout from './pages/seller/SellerLayout';
import SellerDashboardPage from './pages/seller/SellerDashboardPage';
import SellerProductsPage from './pages/seller/SellerProductsPage';
import SellerOrdersPage from './pages/seller/SellerOrdersPage';
import SellerDeliveryPage from './pages/seller/SellerDeliveryPage';
import SellerShopPage from './pages/seller/SellerShopPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/coupons" element={<CouponsPage />} />
            <Route path="/banners" element={<BannersPage />} />
            <Route path="/vendors" element={<VendorsPage />} />
            <Route path="/suppliers" element={<SuppliersPage />} />
            <Route path="/purchase-orders" element={<PurchaseOrdersPage />} />
            <Route path="/returns" element={<ReturnsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/invoices" element={<InvoicesPage />} />
            <Route path="/reviews" element={<ReviewsPage />} />
          </Route>
          {/* Seller portal: each vendor's own login, products and orders. */}
          <Route
            path="/seller/*"
            element={
              <SellerAuthProvider>
                <Routes>
                  <Route path="login" element={<SellerLoginPage />} />
                  <Route path="forgot-password" element={<SellerForgotPasswordPage />} />
                  <Route path="reset-password" element={<SellerResetPasswordPage />} />
                  <Route
                    element={
                      <SellerProtected>
                        <SellerLayout />
                      </SellerProtected>
                    }
                  >
                    <Route index element={<SellerDashboardPage />} />
                    <Route path="products" element={<SellerProductsPage />} />
                    <Route path="orders" element={<SellerOrdersPage />} />
                    <Route path="delivery" element={<SellerDeliveryPage />} />
                    <Route path="shop" element={<SellerShopPage />} />
                  </Route>
                  <Route path="*" element={<Navigate to="/seller" replace />} />
                </Routes>
              </SellerAuthProvider>
            }
          />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
