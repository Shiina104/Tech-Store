import React from "react";
import ReceptionistCustomerSearch from "@/components/Receptionist/CustomerSearch";
import Breadcrumb from "@/components/Common/Breadcrumb";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tìm kiếm khách hàng | Tech Store",
};

const CustomerSearchPage = () => {
  return (
    <main>
      <Breadcrumb title="Tìm kiếm khách hàng" pages={["Receptionist", "Khách hàng"]} />
      <ReceptionistCustomerSearch />
    </main>
  );
};

export default CustomerSearchPage;
