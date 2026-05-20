import React from "react";
import CustomerRepairPage from "@/components/Customer/RepairPage";
import Breadcrumb from "@/components/Common/Breadcrumb";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Phiếu sửa chữa | Tech Store",
  description: "Xem thông tin phiếu sửa chữa của bạn",
};

const CustomerRepairRoute = () => {
  return (
    <main>
      <Breadcrumb title="Phiếu sửa chữa" pages={["Dịch vụ", "Phiếu sửa"]} />
      <CustomerRepairPage />
    </main>
  );
};

export default CustomerRepairRoute;
