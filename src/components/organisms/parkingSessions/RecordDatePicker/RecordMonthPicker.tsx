import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useCallback, useState } from "react";

import {
  recordsCalendarStartYear,
  recordsText as text,
} from "config/recordsText";
import { designTokens } from "theme/designTokens";
import { formatMonth } from "./recordDatePickerUtils";

const rowHeight = designTokens.size.touchTargetMin;

function PickerColumn({
  values,
  value,
  label,
  groupLabel,
  onChange,
}: {
  values: number[];
  value: number;
  label: (value: number) => string;
  groupLabel: string;
  onChange: (value: number) => void;
}) {
  const [initialIndex] = useState(() => values.indexOf(value));
  const attach = useCallback(
    (node: HTMLDivElement | null) => {
      if (node) node.scrollTop = Math.max(0, initialIndex) * rowHeight;
    },
    [initialIndex],
  );

  return (
    <Box
      ref={attach}
      role="group"
      aria-label={groupLabel}
      onScroll={(event) => {
        const index = Math.round(event.currentTarget.scrollTop / rowHeight);
        const next = values[index];
        if (next !== undefined && next !== value) onChange(next);
      }}
      sx={{
        flex: 1,
        minWidth: 0,
        height: rowHeight * 3,
        overflowY: "auto",
        scrollSnapType: "y mandatory",
        scrollbarWidth: "none",
        border: 1,
        borderColor: "divider",
        borderRadius: designTokens.radius.md + "px",
        position: "relative",
        boxSizing: "content-box",
        "&::-webkit-scrollbar": { display: "none" },
      }}
    >
      <Box
        aria-hidden
        sx={{
          position: "sticky",
          top: rowHeight,
          height: rowHeight,
          mb: -rowHeight + "px",
          bgcolor: "action.selected",
          borderRadius: designTokens.radius.sm + "px",
          pointerEvents: "none",
        }}
      />
      <Box aria-hidden sx={{ height: rowHeight }} />
      {values.map((option, index) => (
        <Button
          key={option}
          type="button"
          fullWidth
          aria-pressed={option === value}
          onClick={(event) => {
            const column = event.currentTarget.parentElement;
            if (column) column.scrollTop = index * rowHeight;
            onChange(option);
          }}
          sx={{
            height: rowHeight,
            scrollSnapAlign: "center",
            flexShrink: 0,
            position: "relative",
            px: 0,
            color: "text.primary",
            fontSize: (theme) =>
              option === value
                ? theme.typography.h5.fontSize
                : designTokens.typography.bodySize,
            fontWeight: option === value ? 700 : 400,
          }}
        >
          {label(option)}
        </Button>
      ))}
      <Box aria-hidden sx={{ height: rowHeight }} />
    </Box>
  );
}

export function RecordMonthPicker({
  month,
  today,
  onConfirm,
}: {
  month: string;
  today: string;
  onConfirm: (month: string) => void;
}) {
  const currentYear = Number(today.slice(0, 4));
  const currentMonth = Number(today.slice(5, 7));
  const [year, setYear] = useState(() =>
    Math.max(recordsCalendarStartYear, Number(month.slice(0, 4))),
  );
  const [selectedMonth, setSelectedMonth] = useState(() =>
    Math.min(Number(month.slice(5)), year === currentYear ? currentMonth : 12),
  );
  const monthCount = year === currentYear ? currentMonth : 12;

  function changeYear(value: number) {
    setYear(value);
    setSelectedMonth((previous) =>
      Math.min(previous, value === currentYear ? currentMonth : 12),
    );
  }

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1}>
        <PickerColumn
          values={Array.from(
            { length: currentYear - recordsCalendarStartYear + 1 },
            (_, index) => recordsCalendarStartYear + index,
          )}
          value={year}
          label={text.year}
          groupLabel={text.selectYear}
          onChange={changeYear}
        />
        <PickerColumn
          key={year}
          values={Array.from({ length: monthCount }, (_, index) => index + 1)}
          value={selectedMonth}
          label={text.month}
          groupLabel={text.selectMonthOfYear}
          onChange={setSelectedMonth}
        />
      </Stack>
      <Button
        fullWidth
        variant="contained"
        size="large"
        onClick={() => onConfirm(formatMonth(year, selectedMonth))}
      >
        {text.confirm}
      </Button>
    </Stack>
  );
}
