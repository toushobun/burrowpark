"use client";

import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { checkInText } from "config/checkInText";
import { designTokens } from "theme/designTokens";

type Props = {
  value: string;
  min: number;
  max: number;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function isValidDayCount(value: string, min: number, max: number) {
  const days = Number(value);
  return (
    /^\d+$/.test(value) && Number.isInteger(days) && days >= min && days <= max
  );
}

const buttonSx = {
  minWidth: designTokens.size.touchTargetMin,
  minHeight: designTokens.size.touchTargetMin,
  px: 0,
};

export function DayStepper({ value, min, max, onChange, disabled }: Props) {
  const valid = isValidDayCount(value, min, max);
  const days = Number(value);
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
      <Button
        aria-label={checkInText.decreaseDays}
        type="button"
        variant="outlined"
        disabled={disabled || !valid || days <= min}
        sx={buttonSx}
        onClick={() => onChange(String(days - 1))}
      >
        −
      </Button>
      <TextField
        fullWidth
        type="text"
        value={value}
        error={!valid}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        slotProps={{
          htmlInput: {
            inputMode: "numeric",
            "aria-label": checkInText.days,
          },
        }}
        sx={{ minWidth: 0 }}
      />
      <Typography>{checkInText.dayUnit}</Typography>
      <Button
        aria-label={checkInText.increaseDays}
        type="button"
        variant="contained"
        disabled={disabled || !valid || days >= max}
        sx={buttonSx}
        onClick={() => onChange(String(days + 1))}
      >
        +
      </Button>
    </Stack>
  );
}
