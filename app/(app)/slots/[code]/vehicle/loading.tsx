import { slotDetailText } from "config/slotDetailText";
import { SlotActionSkeleton } from "organisms/slots/SlotActionSkeleton/SlotActionSkeleton";

export default function Loading() {
  return <SlotActionSkeleton title={slotDetailText.editVehicle} rows={4} />;
}
