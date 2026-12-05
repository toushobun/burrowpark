"use client";

import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";

import { checkInText } from "config/checkInText";
import { commonText } from "config/commonText";

import { PlatePhotoInput } from "./PlatePhotoInput/PlatePhotoInput";
import type { usePlatePhotoInput } from "./PlatePhotoInput/usePlatePhotoInput";

type Props = {
  capture: ReturnType<typeof usePlatePhotoInput>;
  phone: string;
  onPhoneChange: (value: string) => void;
  disabled: boolean;
  purpose: "checkin" | "edit";
  existingPhotoUrl?: string | null;
  initialExpanded?: boolean;
};

export function VehicleIdentityFields({
  capture,
  phone,
  onPhoneChange,
  disabled,
  purpose,
  existingPhotoUrl,
  initialExpanded,
}: Props) {
  const phoneField = (
    <TextField
      fullWidth
      label={commonText.phone}
      name="phone"
      type="tel"
      disabled={disabled}
      value={phone}
      onChange={(event) => onPhoneChange(event.target.value)}
      slotProps={{ htmlInput: { maxLength: 21, inputMode: "tel" } }}
    />
  );
  return (
    <Stack spacing={purpose === "checkin" ? 0.5 : 1.5}>
      <PlatePhotoInput
        capture={capture}
        disabled={disabled}
        label={checkInText.plate}
        purpose={purpose}
        existingPhotoUrl={existingPhotoUrl}
        additionalFields={purpose === "checkin" ? phoneField : undefined}
        initialExpanded={initialExpanded}
      />
      {purpose === "edit" && phoneField}
    </Stack>
  );
}
