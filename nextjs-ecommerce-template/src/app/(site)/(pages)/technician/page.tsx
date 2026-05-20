import React from "react";
import TechnicianRepairList from "@/components/Technician";
import Breadcrumb from "@/components/Common/Breadcrumb";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Trang Kỹ Thuật Viên | Tech Store",
  description: "Danh sách phiếu sửa chữa dành cho kỹ thuật viên",
};

const TechnicianPage = () => {
  return (
    <main>
      <Breadcrumb title="Trang Kỹ Thuật Viên" pages={["Technician"]} />
      <TechnicianRepairList />
    </main>
  );
};

export default TechnicianPage;
