import type { Enums, Tables } from "internal/shared/supabase/database.types";

export type ParkingTimestamp = Date | string;

export type ParkingSlotKind = Enums<"slot_kind">;

export type ParkingBillingType = Enums<"billing_type">;

export type ParkingPricingSettings = Pick<
  Tables<"pricing_settings">,
  | "hotel_daily_price_cents"
  | "hotel_checkout_hour"
  | "hotel_previous_day_before_hour"
  | "hourly_price_cents"
>;

export interface SlotStatusFacts {
  kind: ParkingSlotKind;
  present_vehicle: {
    billing_type: ParkingBillingType;
    paid_until?: ParkingTimestamp | null;
    borrow_until?: ParkingTimestamp | null;
  } | null;
  has_open_reservation: boolean;
  active_lease: {
    paid_until?: ParkingTimestamp | null;
  } | null;
}

/** 一笔收款及其历史停车、长租事实。 */
export type MonthlyPayment = {
  id: string;
  amountCents: number;
  method: Enums<"payment_method"> | null;
  purpose: Enums<"payment_purpose">;
  paidAt: string;
  leaseId: string | null;
  slotCode: string | null;
  plate: string | null;
  phone?: string | null;
  tenantName: string | null;
  billingType: ParkingBillingType | null;
};

export type MonthlyPaymentSummary = {
  totalCents: number;
  byMethod: Record<Enums<"payment_method"> | "unspecified", number>;
  byBillingType: Record<ParkingBillingType, number>;
};
