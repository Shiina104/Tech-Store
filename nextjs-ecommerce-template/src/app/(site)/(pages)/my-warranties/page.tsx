import React from "react";
import MyAccount from "@/components/MyAccount";

import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Phiếu bảo hành của tôi | Tech Store",
  description: "Xem lịch sử phiếu bảo hành của bạn",
};

const MyWarrantiesPage = () => {
  return (
    <main>
      <MyAccount defaultTab="warranties" />
    </main>
  );
};

export default MyWarrantiesPage;