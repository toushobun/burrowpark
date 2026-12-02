import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { designTokens } from "theme/designTokens";
import { RecordDatePicker } from "./RecordDatePicker";

const push = vi.hoisted(() => vi.fn<(href: string) => void | Promise<void>>());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

const today = "2026-11-18";
function mount(date = today) {
  const adjacentDate = (delta: number) =>
    new Date(Date.parse(date + "T00:00:00Z") + delta * 86400000)
      .toISOString()
      .slice(0, 10);
  return render(
    <RecordDatePicker
      date={date}
      today={today}
      previousDate={adjacentDate(-1)}
      nextDate={date === today ? null : adjacentDate(1)}
    />,
  );
}

function openPicker(date = today) {
  mount(date);
  fireEvent.click(screen.getByRole("button", { name: /星期/ }));
}

function openMonthPicker() {
  openPicker();
  fireEvent.click(screen.getByRole("button", { name: /选择年月/ }));
}

async function expectDrawerClosed() {
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

async function expectNavigation(date: string) {
  expect(push).toHaveBeenCalledWith(`/records?date=${date}`);
  await expectDrawerClosed();
}

describe("RecordDatePicker", () => {
  beforeEach(() => {
    push.mockReset();
  });

  it("今天显示星期与今天标识，后一天不可点", () => {
    mount();
    expect(
      screen.getByRole("button", { name: "11月18日 星期三（今天）" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "后一天" })).toBeDisabled();
  });

  it("过去日期不显示今天标识，前后一天可点", () => {
    mount("2026-11-17");
    expect(
      screen.getByRole("button", { name: "11月17日 星期二" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "前一天" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "后一天" })).toBeEnabled();
  });

  it.each([
    ["前一天", "2026-11-16"],
    ["后一天", "2026-11-18"],
  ])("点击%s直接跳转", async (label, target) => {
    mount("2026-11-17");
    fireEvent.click(screen.getByRole("button", { name: label }));
    await expectNavigation(target);
  });

  it("跳转中显示加载并禁用三个日期按钮", async () => {
    let finish!: () => void;
    push.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    mount("2026-11-17");
    fireEvent.click(screen.getByRole("button", { name: "后一天" }));
    const dateButton = screen.getByRole("button", { name: /星期/ });
    expect(dateButton).toBeDisabled();
    expect(dateButton).toHaveAttribute("aria-busy", "true");
    expect(
      screen.getByRole("progressbar", { name: "正在加载记录" }),
    ).toBeInTheDocument();
    for (const label of ["前一天", "后一天"]) {
      const button = screen.getByRole("button", { name: label });
      expect(button).toBeDisabled();
      fireEvent.click(button);
    }
    expect(push).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    expect(dateButton).toBeEnabled();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it.each(["2026年11月18日", "回到今天"])(
    "点击当前日期入口%s仅关闭抽屉",
    async (label) => {
      openPicker();
      fireEvent.click(screen.getByRole("button", { name: label }));
      await expectDrawerClosed();
      expect(push).not.toHaveBeenCalled();
    },
  );

  it("点日期直接跳转并关闭抽屉", async () => {
    openPicker();
    fireEvent.click(screen.getByRole("button", { name: "2026年11月10日" }));
    await expectNavigation("2026-11-10");
  });

  it("今天显示今，未来日期及下个月不可点", () => {
    openPicker();
    expect(
      screen.getByRole("grid", { name: "2026年11月 日历" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("columnheader")).toHaveLength(7);
    expect(screen.getAllByRole("gridcell")).toHaveLength(35);
    const todayButton = screen.getByRole("button", {
      name: "2026年11月18日",
    });
    expect(todayButton).toHaveTextContent("今");
    expect(todayButton).toHaveAttribute("aria-current", "date");
    expect(todayButton).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "2026年11月19日" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "下个月" })).toBeDisabled();
  });

  it("回到今天跳转并关闭抽屉", async () => {
    openPicker("2026-11-17");
    fireEvent.click(screen.getByRole("button", { name: "回到今天" }));
    await expectNavigation(today);
  });

  it("上个月可切换且关闭不跳转", async () => {
    openPicker();
    fireEvent.click(screen.getByRole("button", { name: "上个月" }));
    expect(
      screen.getByRole("button", { name: "选择年月 2026年10月" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "关闭" }));
    await expectDrawerClosed();
    expect(push).not.toHaveBeenCalled();
  });

  it("2025年1月已达到日历下限", () => {
    openPicker("2025-01-15");
    expect(screen.getByRole("button", { name: "上个月" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "下个月" })).toBeEnabled();
  });

  it("滚动月份并切回今年时限制未来月份", () => {
    openMonthPicker();
    fireEvent.click(screen.getByRole("button", { name: "2025年" }));
    const months = screen.getByRole("group", { name: "选择月份" });
    fireEvent.scroll(months, {
      target: { scrollTop: 11 * designTokens.size.touchTargetMin },
    });
    expect(screen.getByRole("button", { name: "12月" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "2026年" }));
    expect(screen.queryByRole("button", { name: "12月" })).toBeNull();
    expect(screen.getByRole("button", { name: "11月" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "确定" }));
    expect(push).not.toHaveBeenCalled();
  });

  it("年月选择不展示未来月份，确定只切换日历", () => {
    openMonthPicker();
    expect(screen.queryByRole("button", { name: "12月" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "2025年" }));
    fireEvent.click(screen.getByRole("button", { name: "12月" }));
    fireEvent.click(screen.getByRole("button", { name: "确定" }));
    expect(
      screen.getByRole("button", { name: "选择年月 2025年12月" }),
    ).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});
