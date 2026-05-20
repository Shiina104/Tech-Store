import React from "react";
import CustomerQueuePage from "@/components/Customer/QueuePage";
import Breadcrumb from "@/components/Common/Breadcrumb";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Lấy số thứ tự | NextCommerce",
  description: "Lấy số thứ tự và xem hàng chờ",
};

const CustomerQueueRoute = () => {
  return (
    <main>
      <Breadcrumb title="Số thứ tự" pages={["Dịch vụ", "Lấy số"]} />
      <CustomerQueuePage />
    </main>
  );
};

export default CustomerQueueRoute;
