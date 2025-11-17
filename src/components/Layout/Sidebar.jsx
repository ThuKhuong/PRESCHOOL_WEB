import { Menu } from "antd";
import {
  HomeOutlined,
  TeamOutlined,
  ToolOutlined,
  CloudUploadOutlined,
  BarChartOutlined,
  ReadOutlined,
} from "@ant-design/icons";
import { Link, useLocation } from "react-router-dom";

export default function SidebarMenu() {
  const { pathname } = useLocation();
  let role = null
  try {
    const u = JSON.parse(localStorage.getItem('user') || 'null')
    role = u?.role || null
  } catch {}

  const adminItems = [
    {
      key: "/dashboard",
      icon: <HomeOutlined />,
      label: <Link to="/dashboard">Tổng quan</Link>,
    },
    {
      key: "/users",
      icon: <TeamOutlined />,
      label: <Link to="/users">Người dùng và Quyền</Link>,
    },
    {
      key: "/classrooms",
      icon: <ReadOutlined />,
      label: <Link to="/classrooms">Năm học và Lớp học</Link>,
    },
    {
      key: "/assets",
      icon: <ToolOutlined />,
      label: <Link to="/assets">Tài sản và CSVC</Link>,
    },
    {
      key: "/backup",
      icon: <CloudUploadOutlined />,
      label: <Link to="/backup">Sao lưu và Phục hồi</Link>,
    },
    {
      key: "/reports",
      icon: <BarChartOutlined />,
      label: <Link to="/reports">Báo cáo tổng hợp</Link>,
    },
  ]

  const teacherItems = [
    {
      key: "/teacher",
      icon: <ReadOutlined />,
      label: <Link to="/teacher">Bảng điều khiển Giáo viên</Link>,
    },
    {
      key: "/teacher/attendance",
      icon: <ReadOutlined />,
      label: <Link to="/teacher/attendance">Điểm danh hằng ngày</Link>,
    },
    {
      key: "/teacher/activities",
      icon: <ReadOutlined />,
      label: <Link to="/teacher/activities">Hoạt động</Link>,
    },
    {
      key: "/teacher/notifications",
      icon: <ReadOutlined />,
      label: <Link to="/teacher/notifications">Thông báo</Link>,
    },
    {
      key: "/teacher/roster",
      icon: <TeamOutlined />,
      label: <Link to="/teacher/roster">Danh sách lớp</Link>,
    },
  ]

  return (
    <>
      <div
        style={{
          height: 64,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 18,
          fontWeight: 600,
          color: "#fff",
          background: "#001529",
          borderBottom: "1px solid rgba(255,255,255,0.15)",
        }}
      >
        Preschool Admin
      </div>

      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[pathname]}
        items={role === 'teacher' ? teacherItems : adminItems}
      />
    </>
  );
}
