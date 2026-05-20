import React from "react";
import OrderDetailView from "@/components/Orders/OrderDetailView";
import Breadcrumb from "@/components/Common/Breadcrumb";

import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Chi tiết đơn hàng | Tech Store",
  description: "Xem chi tiết đơn hàng của bạn",
};

type Props = {
  params: Promise<{ id: string }>;
};

const OrderDetailPage = async ({ params }: Props) => {
  const { id } = await params;
  const orderId = parseInt(id, 10);

  return (
    <main>
      <Breadcrumb title={"Chi tiết đơn hàng"} pages={["my-orders", `#${orderId}`]} />
      <section className="overflow-hidden py-20 bg-gray-2">
        <div className="max-w-[1170px] w-full mx-auto px-4 sm:px-8 xl:px-0">
          <OrderDetailView orderId={orderId} />
        </div>
      </section>
    </main>
  );
};

export default OrderDetailPage;
