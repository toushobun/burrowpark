import { describe, expect, it } from "vitest";
import { shiftBusinessMonth } from "internal/parking";
import {
  buildCalendarDays,
  dateLabel,
  fullDateLabel,
  isFutureDate,
} from "./recordDatePickerUtils";

describe("recordDatePickerUtils", () => {
  it("按周日开头生成日历并支持闰年", () => {
    expect(buildCalendarDays("2026-11")[0]).toBe("2026-11-01");
    expect(buildCalendarDays("2026-11")).toHaveLength(30);
    const february = buildCalendarDays("2028-02");
    expect(february.slice(0, 2)).toEqual([null, null]);
    expect(february.at(-1)).toBe("2028-02-29");
    expect(february.filter(Boolean)).toHaveLength(29);
  });

  it("按营业日期格式化星期和今天", () => {
    expect(dateLabel("2026-11-30", "2026-11-30")).toBe(
      "11月30日 星期一（今天）",
    );
    expect(dateLabel("2026-11-18", "2026-11-30")).toBe("11月18日 星期三");
    expect(fullDateLabel("2026-11-18")).toBe("2026年11月18日");
  });

  it("跨年切月并限制未来日期", () => {
    expect(shiftBusinessMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftBusinessMonth("2026-12", 1)).toBe("2027-01");
    expect(isFutureDate("2026-11-19", "2026-11-18")).toBe(true);
    expect(isFutureDate("2026-11-18", "2026-11-18")).toBe(false);
  });
});
