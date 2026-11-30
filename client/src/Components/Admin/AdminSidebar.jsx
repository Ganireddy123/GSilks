import Box from "@mui/material/Box";
import { NavLink } from "react-router-dom";
import { adminColors } from "./adminTheme";

const items = [
  { label: "Overview", to: "/admin", end: true },
  { label: "Products", to: "/admin/products" },
  { label: "Collections", to: "/admin/collections" },
  { label: "Orders", to: "/admin/orders" },
  { label: "Customers", to: "/admin/customers" },
  { label: "Subscribers", to: "/admin/subscribers" },
  { label: "Settings", to: "/admin/settings" },
];

export default function AdminSidebar({ onNavigate }) {
  return (
    <Box
      component="nav"
      aria-label="Admin"
      sx={{
        height: 60,
        display: "flex",
        alignItems: "stretch",
        gap: "4px",
        overflowX: "auto",
        whiteSpace: "nowrap",
        scrollbarWidth: "thin",
        "&::-webkit-scrollbar": { height: 3 },
        "&::-webkit-scrollbar-thumb": { bgcolor: adminColors.border },
      }}
    >
      {items.map(({ label, to, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          style={({ isActive }) => ({
            display: "inline-flex",
            alignItems: "center",
            padding: "0 15px",
            borderBottom: `2px solid ${isActive ? adminColors.tab : "transparent"}`,
            color: isActive ? adminColors.maroon : adminColors.muted,
            fontFamily: '"Inter", Arial, sans-serif',
            fontSize: 13,
            letterSpacing: "0.2em",
            textDecoration: "none",
            textTransform: "uppercase",
          })}
        >
          {label}
        </NavLink>
      ))}
    </Box>
  );
}
