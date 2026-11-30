import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RecordDatePicker } from "./RecordDatePicker";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

const today = "2026-11-18";
function mount(date = today) {
  return render(
    <RecordDatePicker
      date={date}
      today={today}
      previousDate={date === today ? "2026-11-17" : "2026-11-16"}
      nextDate={date === today ? null : today}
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

async function expectNavigation(date: string) {
  expect(push).toHaveBeenCalledWith(`/records?date=${date}`);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

describe("RecordDatePicker", () => {
  beforeEach(() => {
    push.mockClear();
  });

  it("今天显示星期与今天标识，后一天不可点", () => {
    mount();
    expect(
      screen.getByRole("button", { name: "11月18日 星期三（今天）" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "后一天" })).toBeDisabled();
  });

  it("过去日期不显示今天标识，前后一天链接正确", () => {
    mount("2026-11-17");
    expect(
      screen.getByRole("button", { name: "11月17日 星期二" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "前一天" })).toHaveAttribute(
      "href",
      "/records?date=2026-11-16",
    );
    expect(screen.getByRole("link", { name: "后一天" })).toHaveAttribute(
      "href",
      "/records?date=2026-11-18",
    );
  });

  it("点日期直接跳转并关闭抽屉", async () => {
    openPicker();
    fireEvent.click(screen.getByRole("button", { name: "2026年11月10日" }));
    await expectNavigation("2026-11-10");
  });

  it("今天显示今，未来日期及下个月不可点", () => {
    openPicker();
    expect(
      screen.getByRole("button", { name: "2026年11月18日" }),
    ).toHaveTextContent("今");
    expect(
      screen.getByRole("button", { name: "2026年11月18日" }),
    ).toHaveAttribute("aria-pressed", "true");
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
