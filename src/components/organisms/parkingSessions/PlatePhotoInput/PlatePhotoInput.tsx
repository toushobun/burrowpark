"use client";

import CameraAltIcon from "@mui/icons-material/CameraAlt";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import PhotoCameraOutlined from "@mui/icons-material/PhotoCameraOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useId, useRef, useState, type ReactNode } from "react";

import { checkInText } from "config/checkInText";
import { platePhotoText } from "config/platePhotoText";
import { formatPlateForDisplay } from "internal/parking";
import { designTokens } from "theme/designTokens";

import type { usePlatePhotoInput } from "./usePlatePhotoInput";

type Props = {
  capture: ReturnType<typeof usePlatePhotoInput>;
  label: string;
  purpose: "checkin" | "lease" | "edit";
  existingPhotoUrl?: string | null;
  disabled: boolean;
  additionalFields?: ReactNode;
  initialExpanded?: boolean;
};

const bigButtonSx = { minHeight: designTokens.size.touchTargetMin };

export function PlatePhotoInput({
  capture,
  label,
  purpose,
  disabled,
  existingPhotoUrl,
  additionalFields,
  initialExpanded,
}: Props) {
  const photoInput = useRef<HTMLInputElement>(null);
  const {
    plate,
    photoUrl: newPhotoUrl,
    recognitionStatus,
    recognizedPlate,
    photoChosen,
    clearPhoto,
    changePlate,
    applySuggestion,
  } = capture;
  const photoUrl = newPhotoUrl ?? existingPhotoUrl;
  const editing = purpose === "edit";
  const collapsible = purpose === "checkin";
  const fieldsId = useId();
  const [expanded, setExpanded] = useState(initialExpanded ?? Boolean(plate));
  const [previousStatus, setPreviousStatus] = useState(recognitionStatus);
  if (previousStatus !== recognitionStatus) {
    setPreviousStatus(recognitionStatus);
    if (recognitionStatus === "filled") setExpanded(true);
  }
  const busyText =
    recognitionStatus === "loading"
      ? platePhotoText.loadingModels[purpose]
      : recognitionStatus === "recognizing"
        ? platePhotoText.recognizing
        : null;

  return (
    <>
      <input
        accept="image/*"
        capture="environment"
        hidden
        disabled={disabled}
        onChange={(event) => {
          void photoChosen(event.target.files?.[0]);
          event.target.value = "";
        }}
        ref={photoInput}
        type="file"
      />
      {(!editing || !photoUrl) && (
        <Button
          disabled={disabled}
          fullWidth
          onClick={() => photoInput.current?.click()}
          size="large"
          startIcon={collapsible ? <PhotoCameraOutlined /> : <CameraAltIcon />}
          sx={bigButtonSx}
          type="button"
          variant={collapsible ? "contained" : "outlined"}
        >
          {editing ? platePhotoText.takePlatePhoto : platePhotoText.takePhoto}
        </Button>
      )}
      {photoUrl && (
        <Stack spacing={1}>
          <Box
            alt={platePhotoText.photoPreview}
            component="img"
            src={photoUrl}
            sx={{
              borderRadius: 1,
              maxHeight: 300,
              objectFit: "contain",
              width: "100%",
            }}
          />
          <Stack
            direction="row"
            spacing={1}
            sx={{ justifyContent: editing ? "flex-end" : undefined }}
          >
            <Button
              disabled={disabled}
              onClick={() => photoInput.current?.click()}
              size="large"
              sx={bigButtonSx}
              type="button"
              variant="text"
            >
              {platePhotoText.retakePhoto}
            </Button>
            {!editing && (
              <Button
                disabled={disabled}
                onClick={clearPhoto}
                size="large"
                sx={bigButtonSx}
                type="button"
                variant="text"
              >
                {platePhotoText.removePhoto}
              </Button>
            )}
          </Stack>
        </Stack>
      )}
      {busyText && (
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <CircularProgress size={24} />
          <Typography>{busyText}</Typography>
        </Stack>
      )}
      {recognitionStatus === "failed" && (
        <Typography color="textSecondary">
          {platePhotoText.recognitionFailed[purpose]}
        </Typography>
      )}
      {recognitionStatus === "filled" &&
        (editing ? (
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <CheckCircleIcon color="success" />
            <Typography color="success">
              {platePhotoText.editRecognized}
            </Typography>
          </Stack>
        ) : (
          <Typography color="textSecondary">
            {platePhotoText.recognized}
          </Typography>
        ))}
      {recognitionStatus === "suggestion" && recognizedPlate && (
        <Button
          disabled={disabled}
          fullWidth
          onClick={applySuggestion}
          size="large"
          sx={bigButtonSx}
          type="button"
          variant="text"
        >
          {platePhotoText.recognitionSuggestion(
            formatPlateForDisplay(recognizedPlate),
          )}
        </Button>
      )}
      {collapsible && (
        <Button
          type="button"
          variant="text"
          aria-expanded={expanded}
          aria-controls={fieldsId}
          onClick={() => setExpanded(!expanded)}
          disabled={disabled}
          endIcon={expanded ? <ExpandLess /> : <ExpandMore />}
          sx={{
            ...bigButtonSx,
            px: 1,
            fontSize: designTokens.typography.bodySize,
          }}
        >
          {checkInText.manualIdentity}
        </Button>
      )}
      <Box
        id={fieldsId}
        hidden={collapsible && !expanded}
        sx={collapsible && !expanded ? { display: "none" } : undefined}
      >
        <Stack spacing={1.5}>
          <TextField
            fullWidth
            label={label}
            name="plate"
            disabled={disabled}
            onChange={(event) => changePlate(event.target.value)}
            slotProps={{
              htmlInput: {
                autoCapitalize: "characters",
                autoComplete: "off",
              },
            }}
            sx={{
              "& .MuiInputBase-root": {
                minHeight: designTokens.size.touchTargetMin,
              },
              "& .MuiInputBase-input": {
                fontSize: (theme) => theme.typography.h3.fontSize,
              },
            }}
            value={plate}
          />
          {additionalFields}
        </Stack>
      </Box>
    </>
  );
}
