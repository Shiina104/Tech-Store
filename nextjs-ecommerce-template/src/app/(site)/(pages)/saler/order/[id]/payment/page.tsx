import SalerPaymentPage from "@/components/Saler/PaymentPage";
import Breadcrumb from "@/components/Common/Breadcrumb";

type Props = { params: Promise<{ id: string }> };

const SalerOrderPaymentPage = async ({ params }: Props) => {
  const { id } = await params;
  const orderId = parseInt(id, 10);
  return (
    <main>
      <Breadcrumb
        title={`Thanh toán đơn #${orderId}`}
        pages={["Saler", `Đơn hàng #${orderId}`, "Thanh toán"]}
      />
      <SalerPaymentPage orderId={orderId} />
    </main>
  );
};

export default SalerOrderPaymentPage;
