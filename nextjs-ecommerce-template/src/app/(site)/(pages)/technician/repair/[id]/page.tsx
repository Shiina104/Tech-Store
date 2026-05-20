import React from "react";
import RepairDetail from "@/components/Technician/RepairDetail";
import Breadcrumb from "@/components/Common/Breadcrumb";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Chi tiết phiếu sửa chữa | Tech Store",
};

type Props = {
  params: Promise<{ id: string }>;
};

const TechnicianRepairDetailPage = async ({ params }: Props) => {
  const { id } = await params;
  const repairId = parseInt(id, 10);

  return (
    <main>
      <Breadcrumb title={`Phiếu #${repairId}`} pages={["Technician", `Phiếu #${repairId}`]} />
      <RepairDetail repairId={repairId} />
    </main>
  );
};

export default TechnicianRepairDetailPage;
