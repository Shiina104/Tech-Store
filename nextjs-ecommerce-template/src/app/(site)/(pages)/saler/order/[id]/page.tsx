import SalerOrderDetail from "@/components/Saler/OrderDetail";
import Breadcrumb from "@/components/Common/Breadcrumb";

type Props = { params: Promise<{ id: string }> };

const SalerOrderDetailPage = async ({ params }: Props) => {
  const { id } = await params;
  const orderId = parseInt(id, 10);
  return (
    <main>
      <Breadcrumb
        title={`Đơn hàng #${orderId}`}
        pages={["Saler", `Đơn hàng #${orderId}`]}
      />
      <SalerOrderDetail orderId={orderId} />
    </main>
  );
};

export default SalerOrderDetailPage;
