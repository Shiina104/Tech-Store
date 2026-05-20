import React from "react";
import SalerCustomerSearch from "@/components/Saler/CustomerSearch";
import Breadcrumb from "@/components/Common/Breadcrumb";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tìm kiếm khách hàng | Tech Store",
};

const CustomerSearchPage = () => {
  return (
    <main>
      <Breadcrumb title="Tìm kiếm khách hàng" pages={["Saler", "Khách hàng"]} />
      <SalerCustomerSearch />
    </main>
  );
};

export default CustomerSearchPage;
