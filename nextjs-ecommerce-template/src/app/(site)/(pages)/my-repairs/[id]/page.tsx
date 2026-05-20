import React from "react";
import RepairDetailView from "@/components/RepairTickets/RepairDetailView";
import Breadcrumb from "@/components/Common/Breadcrumb";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Chi tiết phiếu sửa | Tech Store",
  description: "Xem chi tiết phiếu sửa chữa của bạn",
};

type Props = {
  params: Promise<{ id: string }>;
};

const RepairDetailPage = async ({ params }: Props) => {
  const { id } = await params;
  const ticketId = parseInt(id, 10);

  return (
    <main>
      <Breadcrumb
        title="Chi tiết phiếu sửa"
        pages={["Tài khoản", "Phiếu sửa", `#${id}`]}
      />
      <section className="overflow-hidden py-20 bg-gray-2">
        <div className="max-w-[1170px] w-full mx-auto px-4 sm:px-8 xl:px-0">
          <RepairDetailView ticketId={ticketId} />
        </div>
      </section>
    </main>
  );
};

export default RepairDetailPage;
