import React from "react";
import { Metadata } from "next";
import Breadcrumb from "@/components/Common/Breadcrumb";
import ImportStock from "@/components/BranchManager/ImportStock";

export const metadata: Metadata = {
  title: "Nhập hàng | Tech Store",
};

type Props = {
  searchParams: Promise<{
    product_id?: string;
    product_name?: string;
    current_qty?: string;
  }>;
};

const Page = async ({ searchParams }: Props) => {
  const { product_id, product_name, current_qty } = await searchParams;
  return (
    <main>
      <Breadcrumb title="Nhập hàng" pages={["Branch Manager", "Nhập hàng"]} />
      <ImportStock
        productId={product_id ? Number(product_id) : undefined}
        productName={product_name}
        currentQty={current_qty ? Number(current_qty) : undefined}
      />
    </main>
  );
};

export default Page;
