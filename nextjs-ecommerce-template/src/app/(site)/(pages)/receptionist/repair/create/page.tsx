import React from "react";
import CreateRepairPage from "@/components/Receptionist/CreateRepair";
import Breadcrumb from "@/components/Common/Breadcrumb";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tạo phiếu sửa chữa | Tech Store",
};

type Props = {
  searchParams: Promise<{ name?: string; phone?: string; customer?: string }>;
};

const Page = async ({ searchParams }: Props) => {
  const { name, phone, customer } = await searchParams;
  return (
    <main>
      <Breadcrumb
        title="Tạo phiếu sửa chữa"
        pages={["Receptionist", "Tạo phiếu sửa chữa"]}
      />
      <CreateRepairPage
        prefillName={name ?? ""}
        prefillPhone={phone ?? ""}
        prefillCustomerId={customer ? Number(customer) : undefined}
      />
    </main>
  );
};

export default Page;
