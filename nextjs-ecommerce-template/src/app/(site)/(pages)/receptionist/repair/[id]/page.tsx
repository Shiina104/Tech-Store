import ReceptionistRepairDetail from "@/components/Receptionist/RepairDetail";
import Breadcrumb from "@/components/Common/Breadcrumb";

type Props = { params: Promise<{ id: string }> };

const ReceptionistRepairDetailPage = async ({ params }: Props) => {
  const { id } = await params;
  const repairId = parseInt(id, 10);
  return (
    <main>
      <Breadcrumb
        title={`Phiếu #${repairId}`}
        pages={["Lễ tân", `Phiếu #${repairId}`]}
      />
      <ReceptionistRepairDetail repairId={repairId} />
    </main>
  );
};

export default ReceptionistRepairDetailPage;
