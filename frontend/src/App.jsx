import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import SellerCreate from "./pages/SellerCreate.jsx";
import SellerOrders from "./pages/SellerOrders.jsx";
import BuyerShop from "./pages/BuyerShop.jsx";
import TrackingPage from "./pages/TrackingPage.jsx";

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/create"
          element={
            <ProtectedRoute roles={["SELLER"]}>
              <SellerCreate />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller/orders"
          element={
            <ProtectedRoute roles={["SELLER"]}>
              <SellerOrders />
            </ProtectedRoute>
          }
        />
        <Route
          path="/buyer/shop"
          element={
            <ProtectedRoute roles={["BUYER"]}>
              <BuyerShop />
            </ProtectedRoute>
          }
        />
        <Route path="/tracking/:orderId" element={<TrackingPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
