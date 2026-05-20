import React from "react";
import MyAccount from "@/components/MyAccount";

import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Đơn hàng của tôi | Tech Store",
  description: "Xem lịch sử đơn hàng của bạn",
};

const MyOrdersPage = () => {
  return (
    <main>
      <MyAccount defaultTab="orders" />
    </main>
  );
};

export default MyOrdersPage;
