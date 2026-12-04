import type { ParkingBillingType } from "internal/parking";

export const checkInText = {
  title: "登记进场",
  missing: "没有这个车位",
  unavailable: "这个车位当前不能登记",
  hasReservation: "此车位有预留，登记后会自动标记为已到场。",
  plate: "车牌号码",
  manualIdentity: "手动输入车牌或手机号",
  billingType: "计费方式",
  days: "停车天数",
  decreaseDays: "减少一天",
  increaseDays: "增加一天",
  unspecifiedMethod: "未区分",
  dayUnit: "天",
  paidUntil: "交到",
  suggestedAmount: "建议金额",
  receivedAmount: "实收金额（元）",
  paymentMethod: "收款方式",
  borrowDuration: "借用时长",
  minuteUnit: "分钟",
  submit: "确认登记",
  submitting: "登记中",
  invalidPlate: "车牌应为 2～10 个字符",
} as const;

export const paymentMethodLabels = {
  wechat: "微信",
  alipay: "支付宝",
  cash: "现金",
} as const;

export const checkInBillingTypeOrder: ParkingBillingType[] = [
  "hotel_daily",
  "hourly",
  "lease",
];
