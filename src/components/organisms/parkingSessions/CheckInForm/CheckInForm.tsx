"use client";

import ArrowBack from "@mui/icons-material/ArrowBack";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";

import { checkInBillingTypeOrder, checkInText } from "config/checkInText";
import { billingTypeLabels, slotDetailText } from "config/slotDetailText";
import type { CheckInFormData, ParkingBillingType } from "internal/parking";
import {
  calculateHotelCheckoutAt,
  formatBusinessDateTime,
  isValidCheckInPhone,
  normalizePlate,
} from "internal/parking";
import type { CheckInActionState } from "internal/parking/adapter/next/checkInActions";
import { InfoCard } from "molecules/display/InfoCard/InfoCard";
import { NoticeBox } from "molecules/display/NoticeBox/NoticeBox";
import { FailureFeedbackDialog } from "molecules/feedback/FailureFeedbackDialog/FailureFeedbackDialog";
import { ChoiceButtonGroup } from "molecules/forms/ChoiceButtonGroup/ChoiceButtonGroup";
import {
  DayStepper,
  isValidDayCount,
} from "molecules/forms/DayStepper/DayStepper";
import { PageShell } from "templates/layout/PageShell/PageShell";
import { designTokens } from "theme/designTokens";

import { VehicleIdentityFields } from "../VehicleIdentityFields";
import {
  usePlatePhotoInput,
  type PlatePhotoStory,
} from "../PlatePhotoInput/usePlatePhotoInput";
import { PaymentAmountField, validYuanAmount } from "../PaymentOperationParts";
import { photoUploadFailed } from "./photoUploadStatus";

type Props = {
  form: CheckInFormData | null;
  action: (
    state: CheckInActionState,
    data: FormData,
  ) => Promise<CheckInActionState>;
  initialState?: CheckInActionState;
  storyPhoto?: PlatePhotoStory;
  initialBillingType?: ParkingBillingType;
  initialIdentityExpanded?: boolean;
};

export function CheckInHeader({ name }: { name?: string }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
      <IconButton
        component={Link}
        href="/"
        aria-label={slotDetailText.backToMap}
        color="primary"
      >
        <ArrowBack />
      </IconButton>
      <Typography component="h1" variant="h4" sx={{ flex: 1 }}>
        {checkInText.title}
      </Typography>
      {name && <Typography color="primary">{name}</Typography>}
    </Stack>
  );
}

/** 提供给长辈的大号登记按钮；成功后直接回地图。 */
export function CheckInForm({
  form,
  action,
  initialState,
  storyPhoto,
  initialBillingType,
  initialIdentityExpanded,
}: Props) {
  const router = useRouter();
  const [state, submit, isPending] = useActionState(action, initialState ?? {});
  const capture = usePlatePhotoInput(form?.defaultLeasePlate ?? "", storyPhoto);
  const { plate, photo, photoUrl, isCompressing, markSubmitted } = capture;
  const [phone, setPhone] = useState("");
  const redirectedSession = useRef<string | null>(null);

  useEffect(() => {
    const result = state.result;
    if (!result || !form || redirectedSession.current === result.sessionId) {
      return;
    }
    redirectedSession.current = result.sessionId;
    const params = new URLSearchParams({
      done: "checkin",
      slot: form.code,
      id: result.sessionId,
    });
    // 未拍照时 photoSaved 也为 false，不能误报为照片上传失败。
    if (photoUploadFailed(photo, result.photoSaved)) params.set("photo", "0");
    router.push("/?" + params.toString());
  }, [state.result, form, photo, router]);

  const [billingType, setBillingType] = useState<ParkingBillingType>(
    initialBillingType ??
      (form?.kind === "private"
        ? "hourly"
        : form?.hasLease
          ? "lease"
          : "hotel_daily"),
  );
  const [days, setDays] = useState("1");
  const [borrowMinutes, setBorrowMinutes] = useState<10 | 30 | null>(null);
  const defaultAmount = form
    ? (form.pricing.hotel_daily_price_cents / 100).toFixed(2)
    : "";
  const [amountYuan, setAmountYuan] = useState(defaultAmount);

  if (!form) {
    return (
      <PageShell title={checkInText.title} headerContent={<CheckInHeader />}>
        <Typography variant="h2">{checkInText.missing}</Typography>
      </PageShell>
    );
  }

  const isHotel = billingType === "hotel_daily";
  const isPrivate = form.kind === "private";
  const allowedBilling: ParkingBillingType[] = isPrivate
    ? ["hourly", "free"]
    : checkInBillingTypeOrder.filter(
        (value) => value !== "lease" || form.hasLease,
      );

  const setHotelDays = (nextDays: string) => {
    setDays(nextDays);
    if (isValidDayCount(nextDays, 1, 30)) {
      setAmountYuan(
        ((Number(nextDays) * form.pricing.hotel_daily_price_cents) / 100).toFixed(
          2,
        ),
      );
    }
  };
  const validDays = isValidDayCount(days, 1, 30);
  const suggestedCents = Number(days) * form.pricing.hotel_daily_price_cents;
  const paidUntil = validDays
    ? formatBusinessDateTime(
        calculateHotelCheckoutAt(
          new Date(form.now),
          Number(days),
          form.pricing,
        ),
      )
    : null;
  const normalizedPlate = normalizePlate(plate);
  const validPlate =
    normalizedPlate.length >= 2 && normalizedPlate.length <= 10;
  const normalizedPhone = phone.trim();
  const validPhone = isValidCheckInPhone(normalizedPhone);
  const hasPhoto = Boolean(photo || (storyPhoto && photoUrl));
  const validAmount = validYuanAmount(amountYuan);
  const canSubmit =
    !isPending &&
    !isCompressing &&
    !form.occupied &&
    form.isActive &&
    (!normalizedPlate || validPlate) &&
    (!normalizedPhone || validPhone) &&
    (validPlate || validPhone || hasPhoto) &&
    (!isPrivate || borrowMinutes !== null) &&
    (!isHotel || (validDays && validAmount));

  const available = form.isActive && !form.occupied;
  return (
    <PageShell
      title={checkInText.title}
      headerContent={<CheckInHeader name={form.name} />}
      footer={
        available && !state.result ? (
          <Button
            disabled={!canSubmit}
            fullWidth
            size="large"
            sx={{ minHeight: designTokens.size.primaryActionHeight }}
            type="submit"
            form="check-in-form"
            variant="contained"
          >
            {isPending && (
              <CircularProgress color="inherit" size={24} sx={{ mr: 1 }} />
            )}
            {isPending ? checkInText.submitting : checkInText.submit}
          </Button>
        ) : undefined
      }
    >
      {state.result ? null : !available ? (
        <Typography color="error" variant="h3">
          {checkInText.unavailable}
        </Typography>
      ) : (
        <form
          id="check-in-form"
          action={(data) => {
            markSubmitted();
            if (photo) data.set("photo", photo, "plate.jpg");
            startTransition(() => submit(data));
          }}
        >
          <Stack spacing={2}>
            {form.hasReservation && (
              <Typography variant="body1">
                {checkInText.hasReservation}
              </Typography>
            )}
            <InfoCard>
              <VehicleIdentityFields
                capture={capture}
                disabled={isPending}
                phone={phone}
                onPhoneChange={setPhone}
                purpose="checkin"
                initialExpanded={initialIdentityExpanded}
              />
            </InfoCard>
            <Stack spacing={1}>
              <Typography component="h3" variant="h6">
                {checkInText.billingType}
              </Typography>
              <ChoiceButtonGroup
                options={allowedBilling.map((value) => ({
                  value,
                  label: billingTypeLabels[value],
                }))}
                value={billingType}
                onChange={setBillingType}
                disabled={isPending}
              />
            </Stack>
            {isPrivate && (
              <Stack spacing={1}>
                <Typography component="h3" variant="h6">
                  {checkInText.borrowDuration}
                </Typography>
                <ChoiceButtonGroup<10 | 30>
                  options={([10, 30] as const).map((value) => ({
                    value,
                    label: value + " " + checkInText.minuteUnit,
                  }))}
                  value={borrowMinutes}
                  onChange={setBorrowMinutes}
                  disabled={isPending}
                />
              </Stack>
            )}
            {isHotel && (
              <>
                <Stack spacing={1}>
                  <Typography component="h3" variant="h6">
                    {checkInText.days}
                  </Typography>
                  <DayStepper
                    value={days}
                    min={1}
                    max={30}
                    onChange={setHotelDays}
                    disabled={isPending}
                  />
                </Stack>
                {validDays && (
                  <NoticeBox
                    title={paidUntil && checkInText.paidUntil + " " + paidUntil}
                  >
                    {checkInText.suggestedAmount}：
                    {(suggestedCents / 100).toFixed(2)} 元
                  </NoticeBox>
                )}
                <PaymentAmountField
                  value={amountYuan}
                  onChange={setAmountYuan}
                  disabled={isPending}
                  label={checkInText.receivedAmount}
                />
              </>
            )}
            <input name="slotCode" type="hidden" value={form.code} />
            <input name="billingType" type="hidden" value={billingType} />
            {isHotel && (
              <>
                <input name="days" type="hidden" value={days} />
                <input name="amountYuan" type="hidden" value={amountYuan} />
              </>
            )}
            {isPrivate && borrowMinutes && (
              <input
                name="borrowMinutes"
                type="hidden"
                value={borrowMinutes}
              />
            )}
          </Stack>
        </form>
      )}
      <FailureFeedbackDialog state={state} />
    </PageShell>
  );
}
