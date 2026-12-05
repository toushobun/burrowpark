import Box from "@mui/material/Box";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RecordsView } from "./RecordsView";
import type { ActionState } from "types/actions";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh: vi.fn() }),
}));
const payment = {
  id: "00000000-0000-4000-8000-000000000002",
  amount_cents: 3000,
  method: "cash" as const,
  purpose: "prepay" as const,
  paid_at: "2026-11-21T02:00:00.000Z",
  paid_until: "2026-11-22T04:00:00.000Z",
};
const settlement = {
  ...payment,
  id: "00000000-0000-4000-8000-000000000003",
  amount_cents: 500,
  purpose: "settlement" as const,
  paid_until: null,
};
const records = {
  sessions: [
    {
      id: "00000000-0000-4000-8000-000000000001",
      slot_code: "1",
      slotName: "1号",
      plate: "辽A12345",
      billing_type: "hotel_daily" as const,
      entered_at: "2026-11-21T02:00:00.000Z",
      left_at: null,
      session_payments: [payment, settlement],
    },
  ],
  leasePayments: [],
};
const push = vi.hoisted(() => vi.fn());
const action = vi.fn(
  async (_state: ActionState, _data: FormData): Promise<ActionState> => ({
    success: "已保存",
  }),
);
function mount(
  byPlate = false,
  empty = false,
  single = false,
  unclassified = false,
) {
  return render(
    <Box sx={{ width: 390 }}>
      <RecordsView
        filter={
          byPlate
            ? { kind: "plate", plate: "辽A12345" }
            : { kind: "date", date: "2026-11-21" }
        }
        records={
          empty
            ? { sessions: [], leasePayments: [] }
            : single
              ? {
                  ...records,
                  sessions: [
                    {
                      ...records.sessions[0],
                      session_payments: [settlement],
                    },
                  ],
                }
              : unclassified
                ? {
                    ...records,
                    sessions: [
                      {
                        ...records.sessions[0],
                        session_payments: [{ ...payment, method: null }],
                      },
                    ],
                  }
                : records
        }
        previousDate="2026-11-20"
        nextDate={null}
        today="2026-11-21"
        action={action}
      />
    </Box>,
  );
}
describe("RecordsView", () => {
  it("390px 按日期显示停车记录和收款", () => {
    mount();
    expect(screen.getByText("1号 · 辽A·12345")).toBeInTheDocument();
    expect(screen.getByText("在场", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("30.00 元", { exact: false })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "后一天" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "前一天" })).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "11月21日 星期六（今天）" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "按日期" })).toHaveStyle({
      fontSize: "18px",
    });
  });
  it("未区分收款不显示方式，可只改金额直接提交", async () => {
    action.mockClear();
    mount(false, false, false, true);
    expect(screen.getByText(/预交 · 30.00 元$/)).toBeInTheDocument();
    expect(screen.queryByText(/未区分/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "改金额" }));
    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByRole("combobox", { name: "收款方式" }),
    ).toHaveTextContent("未区分");
    fireEvent.change(
      within(dialog).getByRole("textbox", { name: "金额（元）" }),
      { target: { value: "32.00" } },
    );
    const confirm = within(dialog).getByRole("button", { name: "确定" });
    expect(confirm).toBeEnabled();
    fireEvent.click(confirm);
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    const data = action.mock.calls[0][1];
    expect(data.get("amountYuan")).toBe("32.00");
    expect(data.get("method")).toBe("");
  });

  it("无车牌的停车记录展示手机号并可补录车牌", () => {
    render(
      <RecordsView
        filter={{ kind: "date", date: "2026-11-21" }}
        records={{
          ...records,
          sessions: [
            {
              ...records.sessions[0],
              plate: null,
              phone: "13800138000",
            },
          ],
        }}
        previousDate="2026-11-20"
        nextDate={null}
        today="2026-11-21"
        action={action}
      />,
    );
    expect(screen.getByText("1号 · 未登记车牌")).toBeInTheDocument();
    expect(screen.getByText("手机号：13800138000")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "改车牌" }));
    expect(screen.getByRole("textbox", { name: "车牌" })).toHaveValue("");
  });
  it("390px 按车牌展示搜索框和记录", () => {
    mount(true);
    expect(screen.getByRole("textbox", { name: "车牌" })).toHaveValue(
      "辽A12345",
    );
    expect(screen.getByText("1号 · 辽A·12345")).toBeInTheDocument();
  });
  it("390px 可按租户名与车位号查询长租", () => {
    render(
      <Box sx={{ width: 390 }}>
        <RecordsView
          filter={{ kind: "lease", searchBy: "tenant", query: "" }}
          records={{ sessions: [], leasePayments: [] }}
          previousDate="2026-11-20"
          nextDate={null}
          today="2026-11-21"
          action={action}
        />
      </Box>,
    );
    expect(screen.getByRole("link", { name: "查长租" })).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "租户名" }), {
      target: { value: "王先生" },
    });
    fireEvent.click(screen.getByRole("button", { name: "查询" }));
    expect(push).toHaveBeenLastCalledWith(
      "/records?mode=lease&leaseBy=tenant&leaseQuery=%E7%8E%8B%E5%85%88%E7%94%9F",
    );
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "查询方式" }));
    fireEvent.click(screen.getByRole("option", { name: "车位号" }));
    fireEvent.change(screen.getByRole("textbox", { name: "车位号" }), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "查询" }));
    expect(push).toHaveBeenLastCalledWith(
      "/records?mode=lease&leaseBy=slot&leaseQuery=2",
    );
    expect(screen.queryByText("没有停车记录")).toBeNull();
    expect(screen.getByText("没有长租收款")).toBeInTheDocument();
  });
  it("390px 空结果显示提示", () => {
    mount(false, true);
    expect(screen.getByText("没有停车记录")).toBeInTheDocument();
    expect(screen.queryByText("没有长租收款")).toBeNull();
  });
  it("改车牌时弹出二次确认", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "改车牌" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("确定把");
  });
  it("改金额时确认文案展示金额和收款方式", () => {
    mount();
    fireEvent.click(screen.getAllByRole("button", { name: "改金额" })[0]);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("30.00 元（现金）改成 30.00 元（现金）");
    fireEvent.change(
      within(dialog).getByRole("textbox", { name: "金额（元）" }),
      { target: { value: "3.00" } },
    );
    expect(dialog).toHaveTextContent("30.00 元（现金）改成 3.00 元（现金）");
    fireEvent.mouseDown(
      within(dialog).getByRole("combobox", { name: "收款方式" }),
    );
    expect(screen.queryByRole("option", { name: "未区分" })).toBeNull();
    fireEvent.click(screen.getByRole("option", { name: "微信" }));
    expect(dialog).toHaveTextContent("30.00 元（现金）改成 3.00 元（微信）");
  });
  it("带交到时间的收款不显示删除按钮，结算收款可删除", () => {
    mount();
    const amountButtons = screen.getAllByRole("button", { name: "改金额" });
    expect(amountButtons).toHaveLength(2);
    for (const button of amountButtons) {
      expect(button).toHaveStyle({ flex: "0 0 auto", fontSize: "18px" });
    }
    expect(screen.getAllByRole("button", { name: "删除" })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("5.00 元");
  });
  it("单笔结算收款的三个操作位于同一行", () => {
    mount(false, false, true);
    const plateButton = screen.getByRole("button", { name: "改车牌" });
    expect(plateButton).toHaveStyle({ fontSize: "18px" });
    expect(plateButton.parentElement).toBe(
      screen.getByRole("button", { name: "改金额" }).parentElement,
    );
    expect(plateButton.parentElement).toBe(
      screen.getByRole("button", { name: "删除" }).parentElement,
    );
  });
  it("删除收款前明确提示不可恢复", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "删除" }));
    expect(screen.getByRole("dialog")).toHaveTextContent("删除后不能恢复");
  });
});
