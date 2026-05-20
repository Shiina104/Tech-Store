import RepairPayment from "@/components/Receptionist/RepairPayment";
import Breadcrumb from "@/components/Common/Breadcrumb";

type Props = { params: Promise<{ id: string }> };

const RepairPaymentPage = async ({ params }: Props) => {
  const { id } = await params;
  const repairId = parseInt(id, 10);
  return (
    <main>
      <Breadcrumb
        title={`Thanh toán phiếu #${repairId}`}
        pages={["Lễ tân", `Phiếu #${repairId}`, "Thanh toán"]}
      />
      <RepairPayment repairId={repairId} />
    </main>
  );
};

export default RepairPaymentPage;
