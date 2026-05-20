import React from "react";
import SalerDashboard from "@/components/Saler";
import Breadcrumb from "@/components/Common/Breadcrumb";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Trang bán hàng | Tech Store",
  description: "Quản lý đơn hàng dành cho nhân viên bán hàng",
};

const SalerPage = () => {
  return (
    <main>
      <Breadcrumb title="Trang Bán Hàng" pages={["Saler"]} />
      <SalerDashboard />
    </main>
  );
};

export default SalerPage;
