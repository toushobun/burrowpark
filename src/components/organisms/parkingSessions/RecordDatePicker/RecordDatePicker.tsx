"use client";

import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import KeyboardArrowDown from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUp from "@mui/icons-material/KeyboardArrowUp";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Drawer from "@mui/material/Drawer";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { keyframes, type Theme } from "@mui/material/styles";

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
const dayMin = size.calendarDayMin;
const columns = text.weekdays.length;
const weekGrid = {
  display: "grid",
  gridTemplateColumns: `repeat(${columns}, minmax(${dayMin}px, 1fr))`,
};
const slideMonth = keyframes`
  from { opacity: 0; transform: translateX(var(--calendar-slide-offset)); }
  to { opacity: 1; transform: translateX(0); }
`;
const dateIcon = (theme: Theme) => ({ fontSize: theme.typography.h5.fontSize });
const adjacentDay = { ...touch, flex: 1, px: 1 };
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
  const days = buildCalendarDays(picker.month);
  return (
    <Stack spacing={1}>
      <Button
        fullWidth
        variant="outlined"
        aria-expanded={picker.open}
        aria-busy={picker.pending}
        disabled={picker.pending}
        onClick={picker.openPicker}
        sx={{ ...touch, px: 1, justifyContent: "space-between" }}
      >
        {picker.pending ? (
          <CircularProgress
            aria-label={text.loadingDate}
            size="1em"
            sx={dateIcon}
          />
        ) : (
          <CalendarMonthOutlined sx={dateIcon} />
        )}
        <Box component="span" sx={{ color: "text.primary" }}>
          {dateLabel(date, today)}
        </Box>
        <KeyboardArrowDown />
      </Button>
      <Stack direction="row" spacing={1}>
        <Button
          disabled={picker.pending}
          onClick={() => picker.selectDate(previousDate)}
          variant="outlined"
          startIcon={<ChevronLeft />}
          sx={adjacentDay}
        >
          {text.previous}
        </Button>
        <Button
          disabled={!nextDate || picker.pending}
          onClick={() => picker.selectDate(nextDate)}
          variant="outlined"
          endIcon={<ChevronRight />}
          sx={adjacentDay}
        >
          {text.next}
        </Button>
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
              pb: (theme) =>
                `calc(${theme.spacing(2)} + env(safe-area-inset-bottom, 0px))`,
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
                  key={picker.month}
                  role="grid"
                  aria-label={text.calendar(monthLabel(picker.month))}
                  sx={(theme) => ({
                    maxWidth: size.touchTargetMin * columns,
                    mx: "auto",
                    "--calendar-slide-offset": theme.spacing(
                      picker.slideDirection === "left" ? -3 : 3,
                    ),
                    animation: picker.slideDirection
                      ? `${slideMonth} ${theme.transitions.duration.shorter}ms ${theme.transitions.easing.easeOut}`
                      : "none",
                    "@media (prefers-reduced-motion: reduce)": {
                      animation: "none",
                    },
                  })}
                >
                  <Box role="row" sx={weekGrid}>
                    {text.weekdays.map((weekday) => (
                      <Typography
                        key={weekday}
                        role="columnheader"
                        sx={{
                          textAlign: "center",
                          fontSize: typography.minSize,
                          fontWeight: 700,
                        }}
                      >
                        {weekday}
                      </Typography>
                    ))}
                  </Box>
                  {Array.from(
                    { length: Math.ceil(days.length / columns) },
                    (_, week) => (
                      <Box key={week} role="row" sx={weekGrid}>
                        {text.weekdays.map((weekday, column) => {
                          const day = days[week * columns + column];
                          if (!day) {
                            return <Box key={weekday} role="gridcell" />;
                          }
                          const selected = day === date;
                          const isToday = day === today;
                          return (
                            <Box key={weekday} role="gridcell">
                              <Button
                                aria-label={fullDateLabel(day)}
                                aria-pressed={selected}
                                aria-current={isToday ? "date" : undefined}
                                disabled={isFutureDate(day, today)}
                                onClick={() => picker.selectDate(day)}
                                sx={{
                                  minWidth: dayMin,
                                  minHeight: dayMin,
                                  width: "100%",
                                  aspectRatio: "1",
                                  p: 0,
                                  fontSize: typography.bodySize,
                                  borderRadius: radius.full + "px",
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
                                {isToday
                                  ? text.todayShort
                                  : Number(day.slice(8))}
                              </Button>
                            </Box>
                          );
                        })}
                      </Box>
                    ),
                  )}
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
