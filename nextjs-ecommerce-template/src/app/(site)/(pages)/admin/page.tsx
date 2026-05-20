import React from "react";
import AdminDashboard from "@/components/Admin";
import Breadcrumb from "@/components/Common/Breadcrumb";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tổng quản lý | Tech Store",
  description: "Trang quản lý dành cho admin",
};

const AdminPage = () => {
  return (
    <main>
      <Breadcrumb title="Quản trị hệ thống" pages={["Admin Dashboard"]} />
      <AdminDashboard />
    </main>
  );
};

export default AdminPage;