"use client";

import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useRouter } from "next/navigation";
import {
  startTransition,
  useActionState,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { billingTypeLabels, slotDetailText } from "config/slotDetailText";
import {
  isValidCheckInPhone,
  normalizePlate,
  type SlotDetail,
} from "internal/parking";
import { FailureFeedbackDialog } from "molecules/feedback/FailureFeedbackDialog/FailureFeedbackDialog";
import {
  useSlotOperationPending,
  VehicleEditReturnContext,
} from "organisms/slots/SlotOperationDialog/slotOperationDialogContext";
import { useOperationFeedback } from "providers/OperationFeedbackProvider";
import { designTokens } from "theme/designTokens";
import type { ActionState } from "types/actions";

import {
  usePlatePhotoInput,
  type PlatePhotoStory,
} from "../PlatePhotoInput/usePlatePhotoInput";
import { VehicleIdentityFields } from "../VehicleIdentityFields";

type Props = {
  detail: SlotDetail | null;
  action: (state: ActionState, data: FormData) => Promise<ActionState>;
  showTitle?: boolean;
  storyPhoto?: PlatePhotoStory;
};

export function VehicleEditForm({
  detail,
  action,
  showTitle = true,
  storyPhoto,
}: Props) {
  const router = useRouter();
  const { showNotice } = useOperationFeedback();
  const returnToDetail = useContext(VehicleEditReturnContext);
  const [vehicle] = useState(detail?.presentVehicle);
  const [state, submit, pending] = useActionState(action, {});
  useSlotOperationPending(pending);
  const capture = usePlatePhotoInput(vehicle?.plate ?? "", storyPhoto);
  const { plate, photo, isCompressing, markSubmitted } = capture;
  const [phone, setPhone] = useState(vehicle?.phone ?? "");
  const [identityError, setIdentityError] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const saved = useRef(false);
  const code = detail?.code;
  const sessionId = vehicle?.sessionId;

  useEffect(() => {
    if (!state.success || !code || !sessionId || saved.current) return;
    saved.current = true;
    showNotice({
      kind: "vehicle",
      code,
      id: sessionId,
      message: state.success,
    });
    if (returnToDetail) returnToDetail();
    else router.push("/slots/" + code);
  }, [code, returnToDetail, router, sessionId, showNotice, state.success]);

  if (
    !detail?.isActive ||
    !vehicle ||
    !sessionId ||
    detail.presentVehicle?.sessionId !== sessionId
  ) {
    return (
      <Typography variant="h2">{slotDetailText.vehicleUnavailable}</Typography>
    );
  }

  const normalizedPlate = normalizePlate(plate);
  const normalizedPhone = phone.trim();
  const validPlate =
    !normalizedPlate ||
    (normalizedPlate.length >= 2 && normalizedPlate.length <= 10);
  const validPhone = !normalizedPhone || isValidCheckInPhone(normalizedPhone);
  const hasIdentity = Boolean(
    normalizedPlate ||
    normalizedPhone ||
    photo ||
    vehicle.photoUrl ||
    storyPhoto,
  );

  return (
    <Stack spacing={3}>
      <Stack spacing={0.5}>
        {showTitle && (
          <Typography component="h2" variant="h2">
            {slotDetailText.editVehicle}
          </Typography>
        )}
        <Typography color="textSecondary">
          {detail.name} · {billingTypeLabels[vehicle.billingType]}
        </Typography>
        <Typography
          color={identityError && !hasIdentity ? "error" : "textSecondary"}
          role={identityError && !hasIdentity ? "alert" : undefined}
        >
          {slotDetailText.vehicleIdentityHint}
        </Typography>
      </Stack>
      <form
        action={(data) => {
          if (!photo && !storyPhoto && capture.recognitionStatus !== "idle") {
            setPhotoError(true);
            return;
          }
          if (!hasIdentity) {
            setIdentityError(true);
            return;
          }
          setPhotoError(false);
          markSubmitted();
          if (photo) data.set("photo", photo, "plate.jpg");
          startTransition(() => submit(data));
        }}
      >
        <Stack spacing={3}>
          <input name="sessionId" type="hidden" value={sessionId} />
          <VehicleIdentityFields
            capture={capture}
            phone={phone}
            onPhoneChange={setPhone}
            disabled={pending}
            purpose="edit"
            existingPhotoUrl={vehicle.photoUrl}
          />
          {photoError && !photo && (
            <Typography color="error">
              {slotDetailText.vehiclePhotoFailed}
            </Typography>
          )}
          <Button
            disabled={pending || isCompressing || !validPlate || !validPhone}
            fullWidth
            size="large"
            sx={{ minHeight: designTokens.size.primaryActionHeight }}
            type="submit"
            variant="contained"
          >
            {pending && (
              <CircularProgress color="inherit" size={24} sx={{ mr: 1 }} />
            )}
            {pending
              ? slotDetailText.vehicleSaving
              : slotDetailText.vehicleSave}
          </Button>
        </Stack>
      </form>
      <FailureFeedbackDialog state={state} />
    </Stack>
  );
}
