import { hourlyDetail } from "organisms/slots/SlotDetail/SlotDetail.fixtures";
import type { SlotDetail } from "internal/parking";

export const editableVehicleDetail: SlotDetail = {
  ...hourlyDetail,
  code: "23",
  name: "23号",
  presentVehicle: {
    ...hourlyDetail.presentVehicle!,
    sessionId: "00000000-0000-4000-8000-000000000023",
    plate: null,
    phone: "13812345678",
  },
};
