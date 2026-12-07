import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import AppAPI from "../API";
import { AdminCard, AdminPage, AdminPageHeader, AdminEmpty } from "../Components/Admin/adminUi";
import { cardLabelSx } from "../Components/Admin/adminUiStyles";
import { adminColors } from "../Components/Admin/adminTheme";
import { usePageRefresh } from "../Components/PageRefreshContext";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const dateLabel = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
    : "—";
};
const cardTitleSx = { ...cardLabelSx, mb: "24px" };

function RevenueChart({ data }) {
  const [activeIndex, setActiveIndex] = useState(-1);
  const width = 720;
  const height = 290;
  const padding = { top: 16, right: 18, bottom: 34, left: 64 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const maxValue = Math.max(4, ...data.map((point) => Number(point.revenue || 0)));
  const ticks = Array.from({ length: 5 }, (_, index) => (maxValue / 4) * index);
  const points = data.map((point, index) => ({
    ...point,
    x: padding.left + (data.length < 2 ? chartWidth / 2 : (index / (data.length - 1)) * chartWidth),
    y: padding.top + chartHeight - (Number(point.revenue || 0) / maxValue) * chartHeight,
  }));
  const path = points.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ");
  const activePoint = points[activeIndex];

  return (
    <Box sx={{ position: "relative", width: "100%", overflow: "hidden" }}>
      <Box component="svg" role="img" aria-label="Paid revenue for the last six months" viewBox={`0 0 ${width} ${height}`} sx={{ width: "100%", height: "auto", display: "block", overflow: "visible" }}>
        {ticks.map((tick, index) => {
          const y = padding.top + chartHeight - (tick / maxValue) * chartHeight;
          return (
            <g key={index}>
              <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} stroke={adminColors.tab} strokeDasharray="1 5" />
              <text x={padding.left - 12} y={y + 4} textAnchor="end" fill={adminColors.muted} fontSize="13" fontFamily="Inter, Arial, sans-serif">
                {Math.round(tick).toLocaleString("en-IN")}
              </text>
            </g>
          );
        })}
        <line x1={padding.left} x2={width - padding.right} y1={height - padding.bottom} y2={height - padding.bottom} stroke={adminColors.border} />
        {path && <path d={path} fill="none" stroke={adminColors.gold} strokeWidth="2" />}
        {points.map((point, index) => (
          <g key={`${point.label}-${index}`}>
            <text x={point.x} y={height - 8} textAnchor="middle" fill={adminColors.muted} fontSize="13" fontFamily="Inter, Arial, sans-serif">
              {point.label}
            </text>
            <circle
              cx={point.x}
              cy={point.y}
              r={activeIndex === index ? 4 : 12}
              fill={activeIndex === index ? adminColors.gold : "transparent"}
              stroke={activeIndex === index ? adminColors.gold : "transparent"}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(-1)}
              onFocus={() => setActiveIndex(index)}
              onBlur={() => setActiveIndex(-1)}
              tabIndex={0}
              aria-label={`${point.label}: ${money(point.revenue)}`}
            />
          </g>
        ))}
        {activePoint && (
          <g pointerEvents="none">
            <line x1={activePoint.x} x2={activePoint.x} y1={padding.top} y2={height - padding.bottom} stroke="#C9C3BB" />
            <rect x={Math.min(activePoint.x + 10, width - 190)} y={Math.max(padding.top, activePoint.y - 54)} width="174" height="46" fill="#fff" stroke={adminColors.border} />
            <text x={Math.min(activePoint.x + 22, width - 178)} y={Math.max(padding.top + 17, activePoint.y - 34)} fill={adminColors.ink} fontSize="14" fontFamily="Inter, Arial, sans-serif">{activePoint.label}</text>
            <text x={Math.min(activePoint.x + 22, width - 178)} y={Math.max(padding.top + 35, activePoint.y - 15)} fill={adminColors.gold} fontSize="13" fontFamily="Inter, Arial, sans-serif">revenue : {money(activePoint.revenue)}</text>
          </g>
        )}
      </Box>
    </Box>
  );
}

function StatCard({ label, value, hint, emphasis, loading }) {
  return (
    <AdminCard sx={{ minHeight: 155, boxSizing: "border-box", p: "26px" }}>
      <Typography sx={{ color: adminColors.muted, fontSize: 12, fontWeight: 500, letterSpacing: "0.2em", textTransform: "uppercase" }}>
        {label}
      </Typography>
      {loading ? (
        <Skeleton animation={false} width="55%" height={42} sx={{ mt: "13px" }} />
      ) : (
        <Typography sx={{ mt: "17px", fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 36, lineHeight: 1.05, color: emphasis ? adminColors.maroon : adminColors.ink }}>
          {value}
        </Typography>
      )}
      {loading
        ? <Skeleton animation={false} width="75%" height={24} sx={{ mt: "8px" }} />
        : <Typography sx={{ mt: "8px", color: adminColors.muted, fontSize: 15 }}>{hint}</Typography>}
    </AdminCard>
  );
}

function StatusText({ status }) {
  const isPaid = String(status || "").toUpperCase() === "PAID";
  return (
    <Typography component="span" sx={{ color: isPaid ? adminColors.green : adminColors.muted, fontSize: 12, fontWeight: 500, letterSpacing: "0.15em", textTransform: "uppercase" }}>
      {status || "—"}
    </Typography>
  );
}

export default function AdminDashboard() {
  const refreshVersion = usePageRefresh();
  const token = useSelector((state) => state.auth.token);
  const [dashboard, setDashboard] = useState(null);
  const [orderRows, setOrderRows] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      AppAPI.adminDashboard.get(),
      AppAPI.adminOrders.get(),
      AppAPI.adminProducts.get(),
    ]).then(([dashboardResult, orderResult, productResult]) => {
      if (!active) return;
      setDashboard(dashboardResult.data?.dashboard || {});
      setOrderRows(orderResult.data?.orders || []);
      setProducts(productResult.data?.products || []);
    }).catch((requestError) => {
      if (active) setError(requestError.message || "Unable to load the store overview.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [token, refreshVersion]);

  const data = dashboard || {};
  const activeProducts = products.filter((product) => product.is_active && (product.status || "active") === "active");
  const lowStock = activeProducts.filter((product) => Number(product.stock ?? product.stock_quantity) > 0 && Number(product.stock ?? product.stock_quantity) <= 2).length;
  const soldOut = activeProducts.filter((product) => Number(product.stock ?? product.stock_quantity) <= 0).length;
  const revenueSeries = useMemo(() => {
    const source = Array.isArray(data.revenueByMonth) ? data.revenueByMonth : [];
    return source.slice(-6).map((item) => ({
      ...item,
      label: item.label === "Sep" ? "Sept" : item.label,
      revenue: Number(item.revenue || 0),
    }));
  }, [data.revenueByMonth]);
  const latestOrders = useMemo(() => {
    const rows = [...orderRows].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return rows.slice(0, 5);
  }, [orderRows]);
  const inProgress = Number(data.processingOrders || 0);
  const paidRevenue = Number(data.paidRevenue || 0);
  const awaitingPayment = Number(data.awaitingPayment || 0);

  const stats = [
    { label: "Total orders", value: Number(data.totalOrders || 0).toLocaleString("en-IN"), hint: `${inProgress} in progress` },
    { label: "Paid revenue", value: money(paidRevenue), hint: `${awaitingPayment} awaiting payment`, emphasis: true },
    { label: "Customers", value: Number(data.totalUsers || 0).toLocaleString("en-IN"), hint: "Registered accounts" },
    { label: "Sarees listed", value: Number(data.totalProducts || 0).toLocaleString("en-IN"), hint: `${soldOut} sold out · ${lowStock} low stock` },
  ];
  const attention = [
    ["Orders awaiting confirmation", Number(data.pendingOrders || 0)],
    ["Payments pending", awaitingPayment],
    ["Sold out sarees", soldOut],
    ["Low stock (2 or fewer)", lowStock],
  ];

  return (
    <AdminPage>
      <AdminPageHeader eyebrow="Store overview" title="Good to see you" />
      {error && <Alert severity="error" sx={{ mt: 3, border: `1px solid ${adminColors.border}`, color: adminColors.error, bgcolor: "#fff" }}>{error}</Alert>}

      <Box sx={{ mt: "50px", display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", xl: "repeat(4, 1fr)" }, gap: "20px" }}>
        {stats.map((stat) => <StatCard key={stat.label} {...stat} loading={loading} />)}
      </Box>

      <Box sx={{ mt: "50px", display: "grid", gridTemplateColumns: { xs: "1fr", xl: "1.6fr 1fr" }, gap: "30px", alignItems: "stretch" }}>
        <AdminCard sx={{ minHeight: 432, p: { xs: "22px", md: "30px" } }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
            <Typography sx={cardTitleSx}>Revenue · last 6 months</Typography>
            <Typography sx={{ mb: "24px", color: adminColors.muted, fontSize: 14 }}>Paid orders only</Typography>
          </Box>
          {loading
            ? <Skeleton animation={false} variant="rectangular" height={290} />
            : <RevenueChart data={revenueSeries} />}
        </AdminCard>
        <AdminCard sx={{ minHeight: 432, p: { xs: "22px", md: "30px" } }}>
          <Typography sx={cardTitleSx}>Needs attention</Typography>
          {attention.map(([label, count]) => (
            <Box key={label} sx={{ py: "18px", borderBottom: `1px solid ${adminColors.border}`, display: "flex", justifyContent: "space-between", gap: 2 }}>
              <Typography sx={{ fontSize: 17, color: adminColors.ink }}>{label}</Typography>
              <Typography sx={{ fontSize: 17, color: adminColors.ink }}>{loading ? "—" : count}</Typography>
            </Box>
          ))}
          <Box sx={{ mt: "16px", display: "grid", gap: "4px" }}>
            {[
              ["Review orders", "/admin/orders"],
              ["Manage stock", "/admin/products"],
            ].map(([label, to]) => (
              <Box key={to} component={Link} to={to} sx={{ pt: "8px", pb: "6px", color: adminColors.ink, borderBottom: `1px solid ${adminColors.border}`, fontSize: 13, letterSpacing: "0.15em", textDecoration: "none", textTransform: "uppercase", "&:hover": { color: adminColors.maroon } }}>
                {label}
              </Box>
            ))}
          </Box>
        </AdminCard>
      </Box>

      <AdminCard sx={{ mt: "50px", overflow: "hidden" }}>
        <Box sx={{ px: "30px", py: "28px", borderBottom: `1px solid ${adminColors.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2 }}>
          <Typography sx={{ ...cardTitleSx, mb: 0 }}>Recent orders</Typography>
          <Box component={Link} to="/admin/orders" sx={{ color: adminColors.ink, fontSize: 13, letterSpacing: "0.15em", textDecoration: "none", textTransform: "uppercase", "&:hover": { color: adminColors.maroon } }}>
            All orders
          </Box>
        </Box>
        {loading ? (
          <Box sx={{ p: "30px" }}>{[0, 1, 2, 3].map((row) => <Skeleton key={row} animation={false} height={48} />)}</Box>
        ) : !latestOrders.length ? (
          <AdminEmpty>No orders yet. They will appear here as soon as one is placed.</AdminEmpty>
        ) : (
          <Box sx={{ overflowX: "auto" }}>
            <Box component="table" sx={{ width: "100%", minWidth: 720, borderCollapse: "collapse" }}>
              <Box component="thead">
                <Box component="tr">
                  {["Order", "Customer", "Date", "Total", "Status"].map((heading) => <Box key={heading} component="th" sx={{ height: 56, px: "25px", borderBottom: `1px solid ${adminColors.border}`, textAlign: "left", color: adminColors.muted, fontSize: 12, fontWeight: 500, letterSpacing: "0.2em", textTransform: "uppercase" }}>{heading}</Box>)}
                </Box>
              </Box>
              <tbody>
                {latestOrders.map((order) => (
                  <Box component="tr" key={order.id}>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, fontSize: 17, fontWeight: 500 }}>
                      <Box
                        component={Link}
                        to={`/admin/orders/${order.id}`}
                        sx={{ color: "inherit", textDecoration: "none", "&:hover": { color: adminColors.maroon, textDecoration: "underline" } }}
                      >
                        {order.order_number || order.id}
                      </Box>
                    </Box>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, fontSize: 17 }}>{order.customer_name || order.customer_email || "—"}</Box>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, color: adminColors.muted, fontSize: 17, whiteSpace: "nowrap" }}>{dateLabel(order.created_at)}</Box>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}`, fontSize: 17 }}>{money(order.total_amount)}</Box>
                    <Box component="td" sx={{ px: "25px", py: "14px", borderBottom: `1px solid ${adminColors.border}` }}><StatusText status={order.order_status} /></Box>
                  </Box>
                ))}
              </tbody>
            </Box>
          </Box>
        )}
      </AdminCard>
    </AdminPage>
  );
}
