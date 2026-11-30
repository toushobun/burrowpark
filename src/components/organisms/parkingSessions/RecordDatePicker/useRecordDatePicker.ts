import { useRouter } from "next/navigation";
import { useState } from "react";

import { recordsCalendarStartYear } from "config/recordsText";
import { shiftBusinessMonth } from "internal/parking";
import { formatMonth, isFutureDate } from "./recordDatePickerUtils";

export function useRecordDatePicker(date: string, today: string) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(date.slice(0, 7));
  const [selectingMonth, setSelectingMonth] = useState(false);
  const todayMonth = today.slice(0, 7);
  const earliestMonth = formatMonth(recordsCalendarStartYear, 1);

  function openPicker() {
    setMonth(date.slice(0, 7));
    setSelectingMonth(false);
    setOpen(true);
  }

  function selectDate(value: string) {
    if (isFutureDate(value, today)) return;
    setOpen(false);
    router.push(`/records?date=${value}`);
  }

  function changeMonth(delta: number) {
    const next = shiftBusinessMonth(month, delta);
    if (next <= todayMonth && (delta > 0 || next >= earliestMonth)) {
      setMonth(next);
    }
  }

  return {
    open,
    month,
    selectingMonth,
    todayMonth,
    earliestMonth,
    openPicker,
    closePicker: () => setOpen(false),
    selectDate,
    changeMonth,
    toggleMonthPicker: () => setSelectingMonth(!selectingMonth),
    confirmMonth: (value: string) => {
      setMonth(value);
      setSelectingMonth(false);
    },
  };
}
