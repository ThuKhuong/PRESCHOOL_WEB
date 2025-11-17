import { useState } from "react";
import { Layout } from "antd";
import { MenuFoldOutlined, MenuUnfoldOutlined } from "@ant-design/icons";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";
import SidebarMenu from "./components/Layout/Sidebar";
import AppHeader from "./components/Layout/AppHeader";
import Dashboard from "./pages/Dashboard";
import Users from "./pages/Users";
import Assets from "./pages/Assets";
import Classrooms from "./pages/Classrooms";
import Backup from "./pages/Backup";
import Reports from "./pages/Reports";
import TeacherDashboard from "./pages/TeacherDashboard";
import ClassRoster from "./pages/ClassRoster";
import DailyAttendance from "./pages/DailyAttendance";
import Activities from "./pages/Activities";
import Notifications from "./pages/Notifications";
import RequireRole from "./components/Auth/RequireRole";
import Login from "./pages/Login";
const { Sider, Header, Content } = Layout;

function App() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <Router>
      <Routes>
        {/* Đăng nhập: không hiển thị layout admin */}
        <Route path="/login" element={<Login />} />

        {/* Shell chính: chỉ các trang sau đăng nhập */}
        <Route element={<MainShell collapsed={collapsed} setCollapsed={setCollapsed} />}>
          <Route path="/" element={<HomeRedirect />} />
          <Route
            path="/teacher"
            element={
              <RequireRole role="teacher">
                <TeacherDashboard />
              </RequireRole>
            }
          />
          <Route
            path="/teacher/attendance"
            element={
              <RequireRole role="teacher">
                <DailyAttendance />
              </RequireRole>
            }
          />
          <Route
            path="/teacher/activities"
            element={
              <RequireRole role="teacher">
                <Activities />
              </RequireRole>
            }
          />
          <Route
            path="/teacher/notifications"
            element={
              <RequireRole role="teacher">
                <Notifications />
              </RequireRole>
            }
          />
          <Route
            path="/teacher/roster"
            element={
              <RequireRole role="teacher">
                <ClassRoster />
              </RequireRole>
            }
          />
          <Route
            path="/dashboard"
            element={
              <RequireRole role="admin">
                <Dashboard />
              </RequireRole>
            }
          />
          <Route
            path="/users"
            element={
              <RequireRole role="admin">
                <Users />
              </RequireRole>
            }
          />
          <Route
            path="/classrooms"
            element={
              <RequireRole role="admin">
                <Classrooms />
              </RequireRole>
            }
          />
          <Route
            path="/assets"
            element={
              <RequireRole role="admin">
                <Assets />
              </RequireRole>
            }
          />
          <Route
            path="/backup"
            element={
              <RequireRole role="admin">
                <Backup />
              </RequireRole>
            }
          />
          <Route
            path="/reports"
            element={
              <RequireRole role="admin">
                <Reports />
              </RequireRole>
            }
          />
        </Route>
      </Routes>
    </Router>
  );
}
export default App;

function HomeRedirect() {
  let role = null;
  try {
    const u = JSON.parse(localStorage.getItem("user") || "null");
    role = u?.role || null;
  } catch {}
  const hasToken = !!localStorage.getItem('token')
  if (!hasToken) return <Navigate to="/login" />
  const target = role === "teacher" ? "/teacher" : "/dashboard";
  return <Navigate to={target} />;
}

function MainShell({ collapsed, setCollapsed }) {
  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f5f6fa" }}>
      {/* Sidebar */}
      <Sider
        width={230}
        theme="dark"
        collapsed={collapsed}
        collapsible={false}
        style={{
          background: "#001529",
          minHeight: "100vh",
          transition: "width 0.2s",
        }}
      >
        <SidebarMenu />
      </Sider>

      {/* Main area: Header + Content */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minHeight: "100vh",
        }}
      >
        {/* Header full width, no gap */}
        <Header
          style={{
            background: "#fff",
            padding: "0 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
            minHeight: 64,
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontWeight: 600,
              fontSize: 18,
            }}
          >
            <span
              style={{ fontSize: 22, cursor: "pointer", marginRight: 8 }}
              onClick={() => setCollapsed((prev) => !prev)}
            >
              &#9776;
            </span>
            Hệ thống quản lý Mầm non
          </div>
          <AppHeader />
        </Header>

        {/* Content */}
        <Content
          style={{
            margin: "16px",
            padding: "24px",
            background: "#fff",
            borderRadius: "8px",
            boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
            minHeight: "calc(100vh - 96px)",
            transition: "margin-left 0.2s",
          }}
        >
          <Outlet />
        </Content>
      </div>
    </div>
  )
}