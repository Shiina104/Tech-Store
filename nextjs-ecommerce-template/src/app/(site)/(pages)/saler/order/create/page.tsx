import CreateOrderPage from "@/components/Saler/CreateOrder";
import Breadcrumb from "@/components/Common/Breadcrumb";

const SalerCreateOrderPage = () => {
  return (
    <main>
      <Breadcrumb
        title="Tạo đơn hàng mới"
        pages={["Saler", "Tạo đơn hàng mới"]}
      />
      <CreateOrderPage />
    </main>
  );
};

export default SalerCreateOrderPage;
