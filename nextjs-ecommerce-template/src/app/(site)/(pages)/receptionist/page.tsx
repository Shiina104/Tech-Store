import React from "react";
import ReceptionistDashboard from "@/components/Receptionist";
import Breadcrumb from "@/components/Common/Breadcrumb";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Trang Lễ Tân | Tech Store",
  description: "Quản lý hàng chờ và phiếu sửa chữa dành cho lễ tân",
};

const ReceptionistPage = () => {
  return (
    <main>
      <Breadcrumb title="Trang Lễ Tân" pages={["Receptionist"]} />
      <ReceptionistDashboard />
    </main>
  );
};

export default ReceptionistPage;
