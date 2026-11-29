import { slotDetailText } from "config/slotDetailText";
import { loadSlotDetail } from "internal/parking/adapter/next/loadSlotDetail";
import { updateVehicleAction } from "internal/parking/adapter/next/vehicleActions";
import { VehicleEditForm } from "organisms/parkingSessions/VehicleEditForm/VehicleEditForm";
import { PageShell } from "templates/layout/PageShell/PageShell";

export default async function VehiclePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const detail = await loadSlotDetail(code, new Date());
  return (
    <PageShell backHref={"/slots/" + code} title={slotDetailText.editVehicle}>
      <VehicleEditForm
        action={updateVehicleAction}
        detail={detail}
        showTitle={false}
      />
    </PageShell>
  );
}
