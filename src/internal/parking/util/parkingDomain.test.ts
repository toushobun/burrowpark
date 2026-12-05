// @vitest-environment node

import { describe, expect, it } from "vitest";
import type { MonthlyPayment, SlotStatusFacts } from "../entity/parkingDomain";
import {
  calculateHourlySuggestedAmountCents,
  calculateHotelOverstay,
  extendHotelPaidUntil,
  nextLeaseRenewDate,
  leaseDateToPaidUntil,
  calculateHotelCheckoutAt,
  deriveSlotStatus,
  describeSlotReminder,
  formatBusinessDate,
  formatBusinessDateTime,
  formatBusinessTime,
  formatElapsed,
  formatElapsedDuration,
  formatPlateForDisplay,
  formatVehicleIdentity,
  isValidCheckInPhone,
  getBusinessDate,
  getBusinessDateTime,
  getBusinessMonth,
  getBusinessMonthRange,
  shiftBusinessMonth,
  summarizeMonthlyPayments,
  LEASE_EXPIRING_SOON_DAYS,
  normalizePlate,
  PRIVATE_BORROW_REMINDER_MINUTES,
} from "./parkingDomain";

const createSlotFacts = (
  overrides: Partial<SlotStatusFacts> = {},
): SlotStatusFacts => ({
  kind: "regular",
  present_vehicle: null,
  has_open_reservation: false,
  active_lease: null,
  ...overrides,
});

describe("业务时间", () => {
  it("将 UTC 16:30 转换为上海次日业务日期", () => {
    expect(getBusinessDate("2026-11-18T16:30:00.000Z")).toBe("2026-11-19");
  });

  it("业务日期在 UTC 年末与上海跨年时正确换算", () => {
    expect(getBusinessDate("2026-12-31T16:30:00.000Z")).toBe("2027-01-01");
  });

  it.each(["2026-11-19T00:30:00", "2026-11-19"])(
    "拒绝没有明确时区的时间字符串 %s",
    (value) => {
      expect(() => getBusinessDate(value)).toThrow(
        "时间字符串必须明确指定时区。",
      );
    },
  );

  it("带 +08:00 偏移的时间戳仍按正确的业务日期换算", () => {
    expect(getBusinessDate("2026-11-19T00:30:00+08:00")).toBe("2026-11-19");
  });

  it("将业务日期的指定整点转换为对应的 UTC 时间", () => {
    expect(getBusinessDateTime("2026-11-19", 12)).toBe(
      "2026-11-19T04:00:00.000Z",
    );
  });

  it("将凌晨 5:59 进场按前一天计算酒店交到时间", () => {
    expect(
      calculateHotelCheckoutAt("2026-11-18T21:59:00.000Z", 1, {
        hotel_checkout_hour: 12,
        hotel_previous_day_before_hour: 6,
      }),
    ).toBe("2026-11-19T04:00:00.000Z");
  });

  it("将凌晨 6:00 进场按当天计算酒店交到时间", () => {
    expect(
      calculateHotelCheckoutAt("2026-11-18T22:00:00.000Z", 1, {
        hotel_checkout_hour: 12,
        hotel_previous_day_before_hour: 6,
      }),
    ).toBe("2026-11-20T04:00:00.000Z");
  });

  it("酒店客住宿 0 天时拒绝计算交到时间", () => {
    expect(() =>
      calculateHotelCheckoutAt("2026-11-18T22:00:00.000Z", 0, {
        hotel_checkout_hour: 12,
        hotel_previous_day_before_hour: 6,
      }),
    ).toThrow("住宿天数必须是正整数。");
  });
});

describe("详情页业务时间显示", () => {
  it("按上海时间显示 UTC 与上海处于不同日期的时刻", () => {
    expect(formatBusinessDateTime("2026-11-18T16:30:00.000Z")).toBe(
      "11月19日 00:30",
    );
    expect(formatBusinessDate("2026-11-18T16:30:00.000Z")).toBe("11月19日");
  });

  it("UTC 跨日时按上海时间显示时分并补零", () => {
    expect(formatBusinessTime("2026-11-18T16:05:00.000Z")).toBe("00:05");
    expect(formatBusinessTime("2026-11-19T04:30:00.000Z")).toBe("12:30");
  });

  it("跨月与跨年时日期进位且时分补零", () => {
    expect(formatBusinessDateTime("2026-11-30T16:05:00.000Z")).toBe(
      "12月1日 00:05",
    );
    expect(formatBusinessDate("2026-12-31T16:00:00.000Z")).toBe("1月1日");
  });

  it("跨日停车按真实经过的分钟计算", () => {
    expect(
      formatElapsed("2026-11-18T15:45:00.000Z", "2026-11-18T18:00:59.000Z"),
    ).toBe("已停 2 小时 15 分");
  });

  it("不足一小时只显示分钟且向下取整", () => {
    expect(
      formatElapsed("2026-11-19T00:00:00.000Z", "2026-11-19T00:15:59.000Z"),
    ).toBe("已停 15 分");
    expect(
      formatElapsed("2026-11-19T00:00:00.000Z", "2026-11-19T00:00:59.000Z"),
    ).toBe("已停 0 分");
  });

  it("无时区时间字符串被拒绝，负时长显示零分钟", () => {
    expect(() => formatBusinessDateTime("2026-11-19T12:00:00")).toThrow(
      "时间字符串必须明确指定时区。",
    );
    expect(
      formatElapsed("2026-11-19T01:00:00.000Z", "2026-11-19T00:00:00.000Z"),
    ).toBe("已停 0 分");
  });
});

describe("临停建议金额", () => {
  it.each([
    [0, 500],
    [59, 500],
    [61, 1000],
  ])("停车 %i 分钟时计算建议金额", (durationMinutes, expectedAmount) => {
    expect(
      calculateHourlySuggestedAmountCents(durationMinutes, {
        hourly_price_cents: 500,
      }),
    ).toBe(expectedAmount);
  });
});

describe("车牌格式", () => {
  it("规范化时移除间隔符和空白并转为大写", () => {
    expect(normalizePlate(" 粤b · 12345　")).toBe("粤B12345");
  });

  it("显示时在规范化车牌的第二位后插入间隔符", () => {
    expect(formatPlateForDisplay(" 粤b · 12345 ")).toBe("粤B·12345");
  });

  it("短于三位的车牌不插入间隔符", () => {
    expect(formatPlateForDisplay("粤b")).toBe("粤B");
    expect(formatPlateForDisplay(null)).toBe("");
    expect(formatVehicleIdentity(null, "13800138000")).toBe("13800138000");
    expect(formatVehicleIdentity(null)).toBe("未登记车牌");
    expect(isValidCheckInPhone("13800138000")).toBe(true);
    expect(isValidCheckInPhone("1-----")).toBe(false);
  });
});

describe("车位状态推导", () => {
  const now = "2026-11-19T03:00:00.000Z";

  it("无车、无预留、无长租的普通车位为空", () => {
    expect(deriveSlotStatus(createSlotFacts(), now)).toBe("empty");
  });

  it("无车、无预留、无长租的私人位为空闲私人位", () => {
    expect(deriveSlotStatus(createSlotFacts({ kind: "private" }), now)).toBe(
      "privateIdle",
    );
  });

  it("无车但有未关闭预留时优先显示预留", () => {
    expect(
      deriveSlotStatus(
        createSlotFacts({
          has_open_reservation: true,
          active_lease: { paid_until: "2026-11-20T04:00:00.000Z" },
        }),
        now,
      ),
    ).toBe("reserved");
  });

  it("无车但有未过期长租时显示长租车不在", () => {
    expect(
      deriveSlotStatus(
        createSlotFacts({
          active_lease: { paid_until: "2026-11-20T04:00:00.000Z" },
        }),
        now,
      ),
    ).toBe("leaseAway");
  });

  it("无车但有三天内到期的在租长租时仍显示长租车不在", () => {
    expect(
      deriveSlotStatus(
        createSlotFacts({
          active_lease: { paid_until: "2026-11-22T04:00:00.000Z" },
        }),
        now,
      ),
    ).toBe("leaseAway");
  });

  it("无车且长租交到时间恰好等于当前时间时显示已过期", () => {
    expect(
      deriveSlotStatus(
        createSlotFacts({
          active_lease: { paid_until: now },
        }),
        now,
      ),
    ).toBe("overdue");
  });

  it("有在场车时优先于预留和长租事实", () => {
    expect(
      deriveSlotStatus(
        createSlotFacts({
          present_vehicle: { billing_type: "hourly" },
          has_open_reservation: true,
          active_lease: { paid_until: "2026-11-20T04:00:00.000Z" },
        }),
        now,
      ),
    ).toBe("occupied");
  });

  it("酒店客交到时间恰好等于当前时间时显示已过期", () => {
    expect(
      deriveSlotStatus(
        createSlotFacts({
          present_vehicle: { billing_type: "hotel_daily", paid_until: now },
        }),
        now,
      ),
    ).toBe("overdue");
  });

  it("酒店客交到时间在今天且尚未到期时显示快到期", () => {
    expect(
      deriveSlotStatus(
        createSlotFacts({
          present_vehicle: {
            billing_type: "hotel_daily",
            paid_until: "2026-11-19T04:00:00.000Z",
          },
        }),
        now,
      ),
    ).toBe("expiringSoon");
  });

  it("酒店客交到时间在明天时显示有车", () => {
    expect(
      deriveSlotStatus(
        createSlotFacts({
          present_vehicle: {
            billing_type: "hotel_daily",
            paid_until: "2026-11-20T04:00:00.000Z",
          },
        }),
        now,
      ),
    ).toBe("occupied");
  });

  it.each(["hourly", "free"] as const)(
    "%s 类型的在场车辆显示有车",
    (billingType) => {
      expect(
        deriveSlotStatus(
          createSlotFacts({
            present_vehicle: { billing_type: billingType },
          }),
          now,
        ),
      ).toBe("occupied");
    },
  );

  it("私人位有在场车且借用期限尚未超过时显示借用中", () => {
    expect(
      deriveSlotStatus(
        createSlotFacts({
          kind: "private",
          present_vehicle: {
            billing_type: "hourly",
            borrow_until: "2026-11-19T03:00:00.001Z",
          },
        }),
        now,
      ),
    ).toBe("privateBorrowed");
  });

  it("私人位借用期限恰好等于当前时间时显示已过期", () => {
    expect(
      deriveSlotStatus(
        createSlotFacts({
          kind: "private",
          present_vehicle: { billing_type: "hourly", borrow_until: now },
        }),
        now,
      ),
    ).toBe("overdue");
  });

  it("私人位借用期限超过当前时间后显示已过期", () => {
    expect(
      deriveSlotStatus(
        createSlotFacts({
          kind: "private",
          present_vehicle: {
            billing_type: "hourly",
            borrow_until: "2026-11-19T02:59:59.999Z",
          },
        }),
        now,
      ),
    ).toBe("overdue");
  });
});

describe("业务提醒阈值", () => {
  it("长租快到期阈值为三天", () => {
    expect(LEASE_EXPIRING_SOON_DAYS).toBe(3);
  });

  it("私人位借用提醒阈值为五分钟", () => {
    expect(PRIVATE_BORROW_REMINDER_MINUTES).toBe(5);
  });
});

describe("在场长租车辆状态", () => {
  const now = "2026-11-19T03:00:00.000Z";

  it.each([
    [now, "overdue"],
    ["2026-11-19T04:00:00.000Z", "expiringSoon"],
    ["2026-11-20T04:00:00.000Z", "expiringSoon"],
    ["2026-11-22T04:00:00.000Z", "expiringSoon"],
    ["2026-11-23T04:00:00.000Z", "occupied"],
  ] as const)(
    "交到时间为 %s 时推导长租车辆状态",
    (paidUntil, expectedStatus) => {
      expect(
        deriveSlotStatus(
          createSlotFacts({
            present_vehicle: { billing_type: "lease", paid_until: paidUntil },
          }),
          now,
        ),
      ).toBe(expectedStatus);
    },
  );
});

describe("续费与超时纯函数", () => {
  it("酒店续费跨月保持原时间的时分且从旧截止时间计算", () => {
    expect(extendHotelPaidUntil("2026-01-31T04:30:00.000Z", 2)).toBe(
      "2026-02-02T04:30:00.000Z",
    );
    expect(extendHotelPaidUntil("2026-10-30T04:00:00.000Z", 3)).toBe(
      "2026-11-02T04:00:00.000Z",
    );
  });
  it("长租从月底跨到较短月份时落在有效的最后一天", () => {
    expect(nextLeaseRenewDate("2026-01-31T15:59:59.000Z")).toBe("2026-02-28");
    expect(leaseDateToPaidUntil("2026-02-28")).toBe("2026-02-28T15:59:59.000Z");
    expect(() => leaseDateToPaidUntil("2026-02-30")).toThrow("业务日期无效");
    expect(() => leaseDateToPaidUntil("2026-11-31")).toThrow("业务日期无效");
  });
  it("酒店客超时不足一小时按一小时显示且不足一天按一天收费", () => {
    const result = calculateHotelOverstay(
      "2026-11-19T04:00:00.000Z",
      "2026-11-19T04:01:00.000Z",
      3000,
    );
    expect(result).toEqual({ days: 1, hours: 1, suggestedCents: 3000 });
    expect(
      calculateHotelOverstay(
        "2026-11-19T04:00:00.000Z",
        "2026-11-21T04:01:00.000Z",
        3000,
      ).days,
    ).toBe(3);
  });
});
describe("首页提醒说明文案", () => {
  it("恰好到点时不错误地显示已超时一小时或一分钟", () => {
    for (const kind of ["hotel_daily", "lease", "private"] as const) {
      expect(
        describeSlotReminder(
          kind,
          "2026-11-20T04:00:00.000Z",
          "2026-11-20T04:00:00.000Z",
        ),
      ).toBe("超时 0 分钟");
    }
  });

  it("酒店客当天到期明确显示今天和上海时间", () => {
    expect(
      describeSlotReminder(
        "hotel_daily",
        "2026-11-20T04:00:00.000Z",
        "2026-11-20T03:00:00.000Z",
      ),
    ).toBe("今天 12:00 到期");
  });
  it("长租快到期显示上海业务日期", () => {
    expect(
      describeSlotReminder(
        "lease",
        "2026-11-22T15:59:59.000Z",
        "2026-11-20T03:00:00.000Z",
      ),
    ).toBe("11月22日到期");
  });
  it("过期不足一天按小时显示，超过二十四小时按天向上取整", () => {
    expect(
      describeSlotReminder(
        "hotel_daily",
        "2026-11-20T04:00:00.000Z",
        "2026-11-20T06:00:00.000Z",
      ),
    ).toBe("超时 2 小时");
    expect(
      describeSlotReminder(
        "hotel_daily",
        "2026-11-20T04:00:00.000Z",
        "2026-11-22T04:01:00.000Z",
      ),
    ).toBe("超时 3 天");
  });
  it("私人位按分钟显示剩余与已超时", () => {
    expect(
      describeSlotReminder(
        "private",
        "2026-11-20T03:03:00.000Z",
        "2026-11-20T03:00:00.000Z",
      ),
    ).toBe("借用还剩 3 分钟");
    expect(
      describeSlotReminder(
        "private",
        "2026-11-20T02:58:00.000Z",
        "2026-11-20T03:00:00.000Z",
      ),
    ).toBe("超时 2 分钟");
  });
});

describe("私人位借用和长租初始日期", () => {
  it("还没超时显示剩余向上取整的分钟数", async () => {
    const { describeBorrowRemaining } = await import("./parkingDomain");
    expect(
      describeBorrowRemaining(
        "2026-11-19T04:00:30.000Z",
        "2026-11-19T04:00:00.000Z",
      ),
    ).toBe("还剩 1 分钟");
  });
  it("超时后显示超过的分钟数", async () => {
    const { describeBorrowRemaining } = await import("./parkingDomain");
    expect(
      describeBorrowRemaining(
        "2026-11-19T03:58:00.000Z",
        "2026-11-19T04:00:00.000Z",
      ),
    ).toBe("已超时 2 分钟");
  });
  it("月底起租默认交到下个月最后一日", async () => {
    const { defaultLeasePaidThrough } = await import("./parkingDomain");
    expect(defaultLeasePaidThrough("2026-01-31")).toBe("2026-02-28");
  });
});

describe("月统计月份边界", () => {
  it("上海月初零点前后对应不同的业务月份", () => {
    expect(getBusinessMonth("2026-10-31T15:59:59.999Z")).toBe("2026-10");
    expect(getBusinessMonth("2026-10-31T16:00:00.000Z")).toBe("2026-11");
  });

  it("跨年、二月及闰年都在月初准确换算", () => {
    expect(shiftBusinessMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftBusinessMonth("2026-01", -1)).toBe("2025-12");
    expect(shiftBusinessMonth("2026-02", 1)).toBe("2026-03");
    expect(getBusinessMonthRange("2026-11")).toEqual({
      start: "2026-10-31T16:00:00.000Z",
      end: "2026-11-30T16:00:00.000Z",
    });
    expect(getBusinessMonthRange("2026-02")).toEqual({
      start: "2026-01-31T16:00:00.000Z",
      end: "2026-02-28T16:00:00.000Z",
    });
    expect(getBusinessMonthRange("2028-02").end).toBe(
      "2028-02-29T16:00:00.000Z",
    );
  });
});

describe("月收款整数聚合", () => {
  const payment = (
    overrides: Partial<MonthlyPayment> = {},
  ): MonthlyPayment => ({
    id: "p-1",
    amountCents: 1,
    method: "wechat",
    purpose: "prepay",
    paidAt: "2026-11-19T04:00:00.000Z",
    leaseId: null,
    slotCode: "1",
    plate: "粤B12345",
    tenantName: null,
    billingType: "hotel_daily",
    ...overrides,
  });

  it("没有收款时全部分类显示零", () => {
    expect(summarizeMonthlyPayments([])).toEqual({
      totalCents: 0,
      byMethod: { wechat: 0, alipay: 0, cash: 0, unspecified: 0 },
      byBillingType: { hotel_daily: 0, hourly: 0, lease: 0, free: 0 },
    });
  });

  it("未区分收款方式的金额单独汇总", () => {
    expect(
      summarizeMonthlyPayments([payment({ amountCents: 3000, method: null })]),
    ).toMatchObject({
      totalCents: 3000,
      byMethod: { wechat: 0, alipay: 0, cash: 0, unspecified: 3000 },
      byBillingType: { hotel_daily: 3000 },
    });
  });

  it("长租归类优先于停车方式，金额按整数分逐笔相加", () => {
    expect(
      summarizeMonthlyPayments([
        payment({ amountCents: 101, method: "wechat" }),
        payment({ amountCents: 202, method: "alipay", billingType: "hourly" }),
        payment({ amountCents: 303, method: "cash", leaseId: "lease-1" }),
        payment({ amountCents: 1, method: "cash", billingType: "free" }),
      ]),
    ).toEqual({
      totalCents: 607,
      byMethod: { wechat: 101, alipay: 202, cash: 304, unspecified: 0 },
      byBillingType: { hotel_daily: 101, hourly: 202, lease: 303, free: 1 },
    });
  });

  it("停车关联字段为空时仍计入总金额与收款方式", () => {
    expect(
      summarizeMonthlyPayments([
        payment({ billingType: null, amountCents: 10 }),
      ]),
    ).toMatchObject({ totalCents: 10, byMethod: { wechat: 10 } });
  });
});

describe("formatElapsedDuration", () => {
  it("不足一小时仅显示分钟", () => {
    expect(
      formatElapsedDuration("2026-11-25T00:00:00Z", "2026-11-25T00:15:59Z"),
    ).toBe("15 分");
  });

  it("整小时保留零分钟", () => {
    expect(
      formatElapsedDuration("2026-11-25T00:00:00Z", "2026-11-25T02:00:00Z"),
    ).toBe("2 小时 0 分");
  });

  it("跨天累计总小时数", () => {
    expect(
      formatElapsedDuration("2026-11-25T00:00:00Z", "2026-11-26T05:09:00Z"),
    ).toBe("29 小时 9 分");
  });
});
