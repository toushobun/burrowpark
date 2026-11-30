"use client";

import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import KeyboardArrowDown from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUp from "@mui/icons-material/KeyboardArrowUp";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Drawer from "@mui/material/Drawer";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";

import { recordsText as text } from "config/recordsText";
import { designTokens } from "theme/designTokens";
import { RecordMonthPicker } from "./RecordMonthPicker";
import {
  buildCalendarDays,
  dateLabel,
  fullDateLabel,
  isFutureDate,
  monthLabel,
} from "./recordDatePickerUtils";
import { useRecordDatePicker } from "./useRecordDatePicker";

type Props = {
  date: string;
  today: string;
  previousDate: string;
  nextDate: string | null;
};

const { size, radius, typography, color } = designTokens;
const touch = { minHeight: size.touchTargetMin, fontSize: typography.bodySize };
const dayMin = 48;
const monthArrow = {
  ...touch,
  minWidth: size.touchTargetMin,
  px: 0,
};

export function RecordDatePicker({
  date,
  today,
  previousDate,
  nextDate,
}: Props) {
  const picker = useRecordDatePicker(date, today);
  return (
    <Stack spacing={1}>
      <Button
        fullWidth
        variant="outlined"
        aria-expanded={picker.open}
        onClick={picker.openPicker}
        sx={{ ...touch, px: 1, justifyContent: "space-between" }}
      >
        <CalendarMonthOutlined />
        <Box component="span" sx={{ color: "text.primary" }}>
          {dateLabel(date, today)}
        </Box>
        <KeyboardArrowDown />
      </Button>
      <Stack direction="row" spacing={1}>
        <Button
          component={Link}
          href={`/records?date=${previousDate}`}
          variant="outlined"
          startIcon={<ChevronLeft />}
          sx={{ ...touch, flex: 1, px: 1 }}
        >
          {text.previous}
        </Button>
        {nextDate ? (
          <Button
            component={Link}
            href={`/records?date=${nextDate}`}
            variant="outlined"
            endIcon={<ChevronRight />}
            sx={{ ...touch, flex: 1, px: 1 }}
          >
            {text.next}
          </Button>
        ) : (
          <Button
            disabled
            variant="outlined"
            endIcon={<ChevronRight />}
            sx={{ ...touch, flex: 1, px: 1 }}
          >
            {text.next}
          </Button>
        )}
      </Stack>
      <Drawer
        anchor="bottom"
        open={picker.open}
        onClose={picker.closePicker}
        slotProps={{
          paper: {
            role: "dialog",
            "aria-label": text.datePicker,
            "aria-modal": true,
            sx: {
              borderRadius: `${radius.lg}px ${radius.lg}px 0 0`,
              maxWidth: size.contentMaxWidth,
              mx: "auto",
              px: 1,
              pt: 2,
              pb: "calc(16px + env(safe-area-inset-bottom, 0px))",
              maxHeight: "90dvh",
            },
          },
        }}
      >
        <Stack spacing={1}>
          <Stack
            direction="row"
            sx={{ alignItems: "center", justifyContent: "space-between" }}
          >
            {!picker.selectingMonth && (
              <Button
                variant="outlined"
                aria-label={text.previousMonth}
                disabled={picker.month <= picker.earliestMonth}
                onClick={() => picker.changeMonth(-1)}
                sx={monthArrow}
              >
                <ChevronLeft />
              </Button>
            )}
            <Button
              aria-label={text.selectMonth + " " + monthLabel(picker.month)}
              aria-expanded={picker.selectingMonth}
              onClick={picker.toggleMonthPicker}
              endIcon={
                picker.selectingMonth ? (
                  <KeyboardArrowUp />
                ) : (
                  <KeyboardArrowDown />
                )
              }
              sx={{ ...touch, flex: 1, color: "text.primary", px: 0 }}
            >
              {monthLabel(picker.month)}
            </Button>
            {!picker.selectingMonth && (
              <Button
                variant="outlined"
                aria-label={text.nextMonth}
                disabled={picker.month >= picker.todayMonth}
                onClick={() => picker.changeMonth(1)}
                sx={monthArrow}
              >
                <ChevronRight />
              </Button>
            )}
          </Stack>
          {picker.selectingMonth ? (
            <RecordMonthPicker
              month={picker.month}
              today={today}
              onConfirm={picker.confirmMonth}
            />
          ) : (
            <>
              <Box sx={{ overflowX: "auto" }}>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: `repeat(7, minmax(${dayMin}px, 1fr))`,
                    maxWidth: size.touchTargetMin * 7,
                    mx: "auto",
                  }}
                >
                  {text.weekdays.map((weekday) => (
                    <Typography
                      key={weekday}
                      sx={{
                        textAlign: "center",
                        fontSize: typography.minSize,
                        fontWeight: 700,
                      }}
                    >
                      {weekday}
                    </Typography>
                  ))}
                  {buildCalendarDays(picker.month).map((day, index) => {
                    if (!day) return <Box key={index} />;
                    const selected = day === date;
                    const isToday = day === today;
                    return (
                      <Button
                        key={day}
                        aria-label={fullDateLabel(day)}
                        aria-pressed={selected}
                        disabled={isFutureDate(day, today)}
                        onClick={() => picker.selectDate(day)}
                        sx={{
                          minWidth: dayMin,
                          minHeight: dayMin,
                          width: "100%",
                          aspectRatio: "1",
                          p: 0,
                          fontSize: typography.bodySize,
                          borderRadius: "50%",
                          border: isToday && !selected ? 1 : 0,
                          borderColor: color.brand.green,
                          color: selected
                            ? "primary.contrastText"
                            : isToday
                              ? color.brand.green
                              : "text.primary",
                          bgcolor: selected
                            ? color.brand.green
                            : "transparent",
                          "@media (hover: hover)": {
                            "&:hover": {
                              bgcolor: selected
                                ? color.brand.green
                                : "action.hover",
                            },
                          },
                        }}
                      >
                        {isToday ? text.todayShort : Number(day.slice(8))}
                      </Button>
                    );
                  })}
                </Box>
              </Box>
              <Stack direction="row" sx={{ justifyContent: "space-between" }}>
                <Button sx={touch} onClick={() => picker.selectDate(today)}>
                  {text.backToToday}
                </Button>
                <Button sx={touch} onClick={picker.closePicker}>
                  {text.close}
                </Button>
              </Stack>
            </>
          )}
        </Stack>
      </Drawer>
    </Stack>
  );
}
