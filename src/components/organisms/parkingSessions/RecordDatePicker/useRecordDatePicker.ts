import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { recordsCalendarStartYear } from "config/recordsText";
import { shiftBusinessMonth } from "internal/parking";
import { formatMonth, isFutureDate } from "./recordDatePickerUtils";

export function useRecordDatePicker(date: string, today: string) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(date.slice(0, 7));
  const [selectingMonth, setSelectingMonth] = useState(false);
  const [slideDirection, setSlideDirection] = useState<"left" | "right" | null>(
    null,
  );
  const todayMonth = today.slice(0, 7);
  const earliestMonth = formatMonth(recordsCalendarStartYear, 1);

  function openPicker() {
    if (pending) return;
    setMonth(date.slice(0, 7));
    setSlideDirection(null);
    setSelectingMonth(false);
    setOpen(true);
  }

  function selectDate(value: string | null) {
    if (pending || !value || isFutureDate(value, today)) return;
    setOpen(false);
    if (value === date) return;
    startTransition(() => router.push(`/records?date=${value}`));
  }

  function changeMonth(delta: number) {
    const next = shiftBusinessMonth(month, delta);
    if (next <= todayMonth && (delta > 0 || next >= earliestMonth)) {
      setSlideDirection(delta < 0 ? "left" : "right");
      setMonth(next);
    }
  }

  return {
    open,
    pending,
    slideDirection,
    month,
    selectingMonth,
    todayMonth,
    earliestMonth,
    openPicker,
    closePicker: () => setOpen(false),
    selectDate,
    changeMonth,
    toggleMonthPicker: () => {
      setSlideDirection(null);
      setSelectingMonth(!selectingMonth);
    },
    confirmMonth: (value: string) => {
      setSlideDirection(null);
      setMonth(value);
      setSelectingMonth(false);
    },
  };
}
