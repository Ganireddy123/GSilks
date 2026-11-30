import Home from "../../Pages/Home";
import Login from "../../Pages/Login";
import SignUp from "../../Pages/SignUp";
import ForgotPassword from "../../Pages/ForgotPassword";
import ProductListing from "../../Pages/ProductListing";
import ProductDetail from "../../Pages/Products";
import Cart from "../../Pages/Cart";
import Checkout from "../../Pages/Checkout";
import Orders from "../../Pages/Orders";
import OrderDetails from "../../Pages/OrderDetails";
import Profile from "../../Pages/Profile";
import AdminDashboard from "../../Pages/AdminDashboard";
import AdminProducts from "../../Pages/AdminProducts";
import AdminCategories from "../../Pages/AdminCategories";
import AdminOrders from "../../Pages/AdminOrders";
import AdminUsers from "../../Pages/AdminUsers";
import AdminLogin from "../../Pages/AdminLogin";
import AdminLayout from "../Admin/AdminLayout";
import ProtectedRoute from "./ProtectedRoute";
import Wishlist from "../../Pages/Wishlist";
import Addresses from "../../Pages/Addresses";
import StoreInfo from "../../Pages/StoreInfo";
import Collections from "../../Pages/Collections";
import AdminSubscribers from "../../Pages/AdminSubscribers";
import AdminSettings from "../../Pages/AdminSettings";
import NotFound from "../../Pages/NotFound";

const DefaultRoutes = [
  {
    path: "/",
    element: <Home />,
  },
  { path: "/shop", element: <ProtectedRoute><ProductListing /></ProtectedRoute> },
  { path: "/sarees", element: <ProtectedRoute><ProductListing /></ProtectedRoute> },
  { path: "/new-arrivals", element: <ProtectedRoute><ProductListing /></ProtectedRoute> },
  { path: "/collections", element: <ProtectedRoute><Collections /></ProtectedRoute> },
  { path: "/collections/:slug", element: <ProtectedRoute><ProductListing /></ProtectedRoute> },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/admin/login",
    element: <AdminLogin />,
  },
  {
    path: "/signup",
    element: <SignUp />,
  },
  {
    path: "/register",
    element: <SignUp />,
  },
  {
    path: "/forgot-password",
    element: <ForgotPassword />,
  },
  { path: "/products", element: <ProtectedRoute><ProductListing /></ProtectedRoute> },
  { path: "/products/:id", element: <ProtectedRoute><ProductDetail /></ProtectedRoute> },
  { path: "/product/:id", element: <ProtectedRoute><ProductDetail /></ProtectedRoute> },
  { path: "/wishlist", element: <ProtectedRoute><Wishlist /></ProtectedRoute> },
  { path: "/cart", element: <ProtectedRoute><Cart /></ProtectedRoute> },
  { path: "/checkout", element: <ProtectedRoute><Checkout /></ProtectedRoute> },
  { path: "/orders", element: <ProtectedRoute><Orders /></ProtectedRoute> },
  { path: "/orders/:id", element: <ProtectedRoute><OrderDetails /></ProtectedRoute> },
  { path: "/order/:id", element: <ProtectedRoute><OrderDetails /></ProtectedRoute> },
  { path: "/profile", element: <ProtectedRoute customerOnly><Profile /></ProtectedRoute> },
  { path: "/account", element: <ProtectedRoute><Profile /></ProtectedRoute> },
  { path: "/account/addresses", element: <ProtectedRoute customerOnly><Addresses /></ProtectedRoute> },
  { path: "/about", element: <ProtectedRoute><StoreInfo page="about" /></ProtectedRoute> },
  { path: "/contact", element: <ProtectedRoute><StoreInfo page="contact" /></ProtectedRoute> },
  { path: "/faq", element: <ProtectedRoute><StoreInfo page="faq" /></ProtectedRoute> },
  { path: "/shipping-policy", element: <ProtectedRoute><StoreInfo page="shipping-policy" /></ProtectedRoute> },
  { path: "/returns-policy", element: <ProtectedRoute><StoreInfo page="returns-policy" /></ProtectedRoute> },
  { path: "/privacy-policy", element: <ProtectedRoute><StoreInfo page="privacy-policy" /></ProtectedRoute> },
  { path: "/terms", element: <ProtectedRoute><StoreInfo page="terms" /></ProtectedRoute> },
  { path: "*", element: <ProtectedRoute><NotFound /></ProtectedRoute> },
];

const AdminRoutes = [
  {
    path: "/admin",
    element: <ProtectedRoute admin><AdminLayout /></ProtectedRoute>,
    children: [
      { index: true, element: <AdminDashboard /> },
      { path: "profile", element: <Profile adminOnly /> },
      { path: "dashboard", element: <AdminDashboard /> },
      { path: "products", element: <AdminProducts /> },
      { path: "products/new", element: <AdminProducts /> },
      { path: "products/add", element: <AdminProducts /> },
      { path: "products/:id/edit", element: <AdminProducts /> },
      { path: "categories", element: <AdminCategories /> },
      { path: "collections", element: <AdminCategories /> },
      { path: "orders", element: <AdminOrders /> },
      { path: "orders/:id", element: <AdminOrders /> },
      { path: "customers", element: <AdminUsers /> },
      { path: "users", element: <AdminUsers /> },
      { path: "subscribers", element: <AdminSubscribers /> },
      { path: "settings", element: <AdminSettings /> },
    ],
  },
];

export { DefaultRoutes, AdminRoutes };