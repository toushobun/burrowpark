import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { DayStepper } from "./DayStepper";

function Example({ initial = "1" }: { initial?: string }) {
  const [value, setValue] = useState(initial);
  return <DayStepper value={value} min={1} max={30} onChange={setValue} />;
}

describe("DayStepper", () => {
  it("加减并限制上下边界", () => {
    render(<Example />);
    const minus = screen.getByRole("button", { name: "减少一天" });
    const plus = screen.getByRole("button", { name: "增加一天" });
    const input = screen.getByRole("textbox", { name: "停车天数" });
    expect(minus).toBeDisabled();
    fireEvent.click(plus);
    expect(input).toHaveValue("2");
    fireEvent.click(minus);
    expect(input).toHaveValue("1");
    fireEvent.change(input, { target: { value: "30" } });
    expect(plus).toBeDisabled();
    expect(minus).toBeEnabled();
  });

  it("保留用户直接输入的非法值并禁用加减", () => {
    render(<Example />);
    const input = screen.getByRole("textbox", { name: "停车天数" });
    for (const value of ["", "31", "0", "1.5"]) {
      fireEvent.change(input, { target: { value } });
      expect(input).toHaveValue(value);
      expect(screen.getByRole("button", { name: "减少一天" })).toBeDisabled();
      expect(screen.getByRole("button", { name: "增加一天" })).toBeDisabled();
    }
  });
});
