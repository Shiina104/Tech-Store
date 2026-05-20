import React from "react";
import BranchManagerDashboard from "@/components/BranchManager";
import Breadcrumb from "@/components/Common/Breadcrumb";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Quản lý chi nhánh | Tech Store",
  description: "Trang quản lý chi nhánh dành cho branch manager",
};

const BranchManagerPage = () => {
  return (
    <main>
      <Breadcrumb title="Quản lý chi nhánh" pages={["Branch Manager"]} />
      <BranchManagerDashboard />
    </main>
  );
};

export default BranchManagerPage;
