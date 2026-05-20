import React from "react";
import CustomerWarrantyPage from "@/components/Customer/WarrantyPage";
import Breadcrumb from "@/components/Common/Breadcrumb";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bảo hành sản phẩm | Tech Store",
  description: "Xem thông tin bảo hành sản phẩm của bạn",
};

const CustomerWarrantyRoute = () => {
  return (
    <main>
      <Breadcrumb title="Bảo hành" pages={["Dịch vụ", "Bảo hành"]} />
      <CustomerWarrantyPage />
    </main>
  );
};

export default CustomerWarrantyRoute;
