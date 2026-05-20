import React from "react";
import { Metadata } from "next";
import Breadcrumb from "@/components/Common/Breadcrumb";
import EditStaff from "@/components/BranchManager/EditStaff";

export const metadata: Metadata = {
  title: "Chỉnh sửa nhân viên | Tech Store",
};

type Props = { params: Promise<{ id: string }> };

const Page = async ({ params }: Props) => {
  const { id } = await params;
  return (
    <main>
      <Breadcrumb
        title="Chỉnh sửa nhân viên"
        pages={["Branch Manager", "Nhân viên", "Chỉnh sửa"]}
      />
      <EditStaff staffId={Number(id)} />
    </main>
  );
};

export default Page;
