import React from "react";
import MyAccount from "@/components/MyAccount";

import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Phiếu sửa của tôi | Tech Store",
  description: "Xem lịch sử phiếu sửa của bạn",
};

const MyRepairsPage = () => {
  return (
    <main>
      <MyAccount defaultTab="repairs" />
    </main>
  );
};

export default MyRepairsPage;