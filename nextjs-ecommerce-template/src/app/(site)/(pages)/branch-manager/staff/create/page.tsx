import React from "react";
import { Metadata } from "next";
import Breadcrumb from "@/components/Common/Breadcrumb";
import CreateStaff from "@/components/BranchManager/CreateStaff";

export const metadata: Metadata = {
  title: "Tạo nhân viên mới | Tech Store",
};

const Page = () => {
  return (
    <main>
      <Breadcrumb
        title="Tạo tài khoản nhân viên"
        pages={["Branch Manager", "Nhân viên", "Tạo mới"]}
      />
      <CreateStaff />
    </main>
  );
};

export default Page;
