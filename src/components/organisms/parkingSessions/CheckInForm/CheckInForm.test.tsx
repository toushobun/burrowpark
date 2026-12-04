import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  recognizePlate,
  preloadPlateModels,
  isPlateModelsReady,
} from "internal/plateRecognition";
import { compressPhoto } from "../PlatePhotoInput/compressPhoto";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

vi.mock("internal/plateRecognition", () => ({
  recognizePlate: vi.fn(),
  preloadPlateModels: vi.fn(),
  isPlateModelsReady: vi.fn(),
}));
vi.mock("../PlatePhotoInput/compressPhoto", () => ({ compressPhoto: vi.fn() }));

import type { CheckInFormData } from "internal/parking";

import {
  choosePhoto,
  resetPlatePhotoMocks,
} from "../PlatePhotoInput/platePhotoTestHelpers";
import { CheckInForm } from "./CheckInForm";

const form: CheckInFormData = {
  code: "3",
  name: "3号",
  kind: "regular",
  isActive: true,
  occupied: false,
  hasLease: false,
  hasReservation: false,
  pricing: {
    hotel_daily_price_cents: 3000,
    hotel_checkout_hour: 12,
    hotel_previous_day_before_hour: 6,
    hourly_price_cents: 500,
  },
  now: "2026-11-20T03:00:00.000Z",
};

const action = vi.fn(async (_state: unknown, _data: FormData) => ({}));

function expandIdentity() {
  const toggle = screen.getByRole("button", {
    name: "手动输入车牌或手机号",
  });
  if (toggle.getAttribute("aria-expanded") === "false") fireEvent.click(toggle);
}

function renderForm(
  overrides: Partial<CheckInFormData> = {},
  initialState?: {
    error?: string;
    errorKey?: string;
    success?: string;
    successKey?: string;
    result?: { sessionId: string; plate: string; photoSaved: boolean };
  },
) {
  return render(
    <CheckInForm
      action={action}
      form={{ ...form, ...overrides }}
      initialState={initialState}
    />,
  );
}

describe("CheckInForm", () => {
  beforeEach(() => {
    push.mockReset();
    action.mockReset();
    action.mockResolvedValue({});
    resetPlatePhotoMocks();
  });

  it("顶部返回地图，底部仅保留确认登记", () => {
    renderForm();
    expect(screen.getByRole("link", { name: "返回地图" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "返回上一步" })).toBeNull();
    expect(screen.getByRole("button", { name: "确认登记" })).toHaveAttribute(
      "form",
      "check-in-form",
    );
  });

  it("普通空车位只显示长时停、临时停", () => {
    renderForm();
    expect(screen.getByRole("button", { name: "长时停" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "临时停" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "免费" })).toBeNull();
    expect(screen.queryByRole("button", { name: "长租" })).toBeNull();
  });

  it("手动输入默认折叠，展开后输入，收起仍保留值", async () => {
    renderForm();
    expect(screen.queryByRole("textbox", { name: "车牌号码" })).toBeNull();
    expect(screen.queryByRole("textbox", { name: "手机号" })).toBeNull();
    expandIdentity();
    fireEvent.change(screen.getByRole("textbox", { name: "手机号" }), {
      target: { value: "13800138000" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "手动输入车牌或手机号" }),
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "确认登记" }));
    });
    const data = action.mock.calls[0][1];
    expect(data.get("phone")).toBe("13800138000");
    expect(data.has("paymentMethod")).toBe(false);
    expect(data.get("days")).toBe("1");
    expect(data.get("amountYuan")).toBe("30.00");
  });

  it("有在租长租时显示并默认选中长租", () => {
    renderForm({ hasLease: true });
    expect(screen.getByRole("button", { name: "长租" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.queryByText("实收金额（元）")).toBeNull();
  });

  it("私人位只允许临时停或免费且必须选择借用时长", () => {
    renderForm({ kind: "private" });
    expect(screen.queryByRole("button", { name: "长时停" })).toBeNull();
    expect(screen.queryByRole("button", { name: "长租" })).toBeNull();
    expect(screen.getByRole("button", { name: "临时停" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "10 分钟" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "30 分钟" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "免费" })).toBeInTheDocument();
    expect(screen.queryByText("停车天数")).toBeNull();
    expect(screen.queryByText("实收金额（元）")).toBeNull();
    expandIdentity();
    fireEvent.change(screen.getByRole("textbox", { name: "车牌号码" }), {
      target: { value: "粤b12345" },
    });
    expect(screen.getByRole("button", { name: "确认登记" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "10 分钟" }));
    expect(screen.getByRole("button", { name: "确认登记" })).toBeEnabled();
  });

  it("自动大写车牌，未输完整时禁用提交", () => {
    renderForm();
    expandIdentity();
    const plate = screen.getByRole("textbox", { name: "车牌号码" });
    expect(screen.getByRole("button", { name: "确认登记" })).toBeDisabled();
    fireEvent.change(plate, { target: { value: "粤" } });
    expect(screen.getByRole("button", { name: "确认登记" })).toBeDisabled();
    fireEvent.change(plate, { target: { value: "粤b12345" } });
    expect(plate).toHaveValue("粤B12345");
    expect(screen.getByRole("button", { name: "确认登记" })).toBeEnabled();
  });

  it("仅输入手机号即可登记，清空后禁止登记", () => {
    renderForm();
    expandIdentity();
    const phone = screen.getByRole("textbox", { name: "手机号" });
    fireEvent.change(phone, { target: { value: "13800138000" } });
    expect(screen.getByRole("button", { name: "确认登记" })).toBeEnabled();
    fireEvent.change(phone, { target: { value: "" } });
    expect(screen.getByRole("button", { name: "确认登记" })).toBeDisabled();
  });

  it("照片压缩完成后无需等待车牌识别即可登记", async () => {
    vi.mocked(recognizePlate).mockImplementation(() => new Promise(() => {}));
    const { container } = renderForm();
    choosePhoto(container);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "确认登记" })).toBeEnabled(),
    );
    expect(screen.queryByRole("textbox", { name: "车牌号码" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "删除照片" }));
    expect(screen.getByRole("button", { name: "确认登记" })).toBeDisabled();
  });

  it("默认一天，加减及直接输入更新交到时间和金额", () => {
    renderForm();
    const input = screen.getByRole("textbox", { name: "停车天数" });
    expect(input).toHaveValue("1");
    expect(screen.getByRole("button", { name: "减少一天" })).toBeDisabled();
    expect(screen.getByText("交到 11月21日 12:00")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "增加一天" }));
    expect(input).toHaveValue("2");
    expect(screen.getByText("建议金额：60.00 元")).toBeInTheDocument();
    expect(screen.getByText("交到 11月22日 12:00")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "实收金额（元）" })).toHaveValue(
      "60.00",
    );
    fireEvent.change(input, { target: { value: "12" } });
    expect(screen.getByText("建议金额：360.00 元")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "实收金额（元）" })).toHaveValue(
      "360.00",
    );
    expandIdentity();
    fireEvent.change(screen.getByRole("textbox", { name: "车牌号码" }), {
      target: { value: "粤B12345" },
    });
    expect(screen.getByRole("button", { name: "确认登记" })).toBeEnabled();
    fireEvent.change(input, { target: { value: "" } });
    expect(input).toHaveValue("");
    expect(screen.queryByText(/交到/)).toBeNull();
    expect(screen.getByRole("button", { name: "确认登记" })).toBeDisabled();
    fireEvent.change(input, { target: { value: "31" } });
    expect(input).toHaveValue("31");
    expect(screen.queryByText(/交到/)).toBeNull();
    expect(screen.getByRole("button", { name: "确认登记" })).toBeDisabled();
  });

  it("长时停不显示收款方式且金额必须大于零", () => {
    renderForm();
    expandIdentity();
    fireEvent.change(screen.getByRole("textbox", { name: "车牌号码" }), {
      target: { value: "粤B12345" },
    });
    expect(screen.queryByText("收款方式")).toBeNull();
    expect(screen.queryByRole("button", { name: "微信" })).toBeNull();
    expect(screen.getByRole("button", { name: "确认登记" })).toBeEnabled();
    fireEvent.change(screen.getByRole("textbox", { name: "实收金额（元）" }), {
      target: { value: "0" },
    });
    expect(screen.getByRole("button", { name: "确认登记" })).toBeDisabled();
  });

  it("临时停不显示停车天数和实收金额", () => {
    renderForm();
    fireEvent.click(screen.getByRole("button", { name: "临时停" }));
    expect(screen.queryByText("停车天数")).toBeNull();
    expect(screen.queryByText("实收金额（元）")).toBeNull();
  });

  it("有预留时说明登记将自动关闭预留", () => {
    renderForm({ hasReservation: true });
    expect(screen.getByText(/登记后会自动标记为已到场/)).toBeInTheDocument();
  });

  it("停用或已占用车位不显示登记表单", () => {
    const { rerender } = renderForm({ isActive: false });
    expect(screen.queryByRole("button", { name: "确认登记" })).toBeNull();
    rerender(
      <CheckInForm action={action} form={{ ...form, occupied: true }} />,
    );
    expect(screen.queryByRole("button", { name: "确认登记" })).toBeNull();
  });

  it("冲突失败使用统一对话框反馈", () => {
    renderForm({}, { error: "这个车位刚刚被登记了", errorKey: "once" });
    expect(screen.getByRole("dialog")).toHaveTextContent(
      "这个车位刚刚被登记了",
    );
  });

  it("拍照后出现缩略图、重拍删除与识别加载状态", async () => {
    vi.mocked(recognizePlate).mockImplementation(() => new Promise(() => {}));
    const { container } = renderForm();
    expect(screen.getByRole("button", { name: "拍照" })).toBeInTheDocument();
    choosePhoto(container);
    await waitFor(() =>
      expect(screen.getByRole("img", { name: "车头照片" })).toBeInTheDocument(),
    );
    expect(screen.getByText("正在识别车牌…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "重拍" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "删除照片" }));
    expect(screen.queryByRole("img", { name: "车头照片" })).toBeNull();
  });

  it("压缩期间禁用登记，压缩完成后允许带照片提交", async () => {
    let resolveCompression: (blob: Blob) => void = () => {};
    vi.mocked(compressPhoto).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCompression = resolve;
        }),
    );
    vi.mocked(recognizePlate).mockResolvedValue(null);
    const { container } = renderForm();
    expandIdentity();
    fireEvent.change(screen.getByRole("textbox", { name: "车牌号码" }), {
      target: { value: "粤B12345" },
    });
    expect(screen.getByRole("button", { name: "确认登记" })).toBeEnabled();
    choosePhoto(container);
    expect(screen.getByRole("button", { name: "确认登记" })).toBeDisabled();
    await act(async () => {
      resolveCompression(new Blob(["jpeg"], { type: "image/jpeg" }));
    });
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "确认登记" })).toBeEnabled(),
    );
  });

  it("超出选图后总计十五秒就提示手动输入", async () => {
    vi.mocked(recognizePlate).mockImplementation(() => new Promise(() => {}));
    vi.useFakeTimers();
    try {
      const { container } = renderForm();
      choosePhoto(container);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(15000);
      });
      expect(
        screen.getByText("没认出来，可直接使用照片登记"),
      ).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("首次加载超过 15 秒仍显示组件下载提示，90 秒后回退且不取消模型加载", async () => {
    vi.mocked(isPlateModelsReady).mockReturnValue(false);
    let finishLoad: (ready: boolean) => void = () => {};
    vi.mocked(preloadPlateModels).mockImplementation(
      () =>
        new Promise((resolve) => {
          finishLoad = resolve;
        }),
    );
    vi.useFakeTimers();
    try {
      const { container } = renderForm({ defaultLeasePlate: "粤B12345" });
      choosePhoto(container);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(16000);
      });
      expect(screen.getByText(/首次识别需下载组件/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "确认登记" })).toBeEnabled();
      expect(recognizePlate).not.toHaveBeenCalled();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(74000);
      });
      expect(
        screen.getByText("没认出来，可直接使用照片登记"),
      ).toBeInTheDocument();
      await act(async () => finishLoad(true));
      expect(recognizePlate).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("重拍识别失败时不会沿用上一张照片识别的车牌", async () => {
    vi.mocked(recognizePlate)
      .mockResolvedValueOnce("辽A12345")
      .mockResolvedValueOnce(null);
    const { container } = renderForm();
    choosePhoto(container);
    const plateInput = await screen.findByRole("textbox", {
      name: "车牌号码",
    });
    expect(plateInput).toHaveValue("辽A12345");
    choosePhoto(container);
    expect(plateInput).toHaveValue("");
    await waitFor(() =>
      expect(
        screen.getByText("没认出来，可直接使用照片登记"),
      ).toBeInTheDocument(),
    );
    expect(plateInput).toHaveValue("");
  });

  it("删除照片清空自动车牌但保留手动修改的车牌", async () => {
    vi.mocked(recognizePlate).mockResolvedValue("辽A12345");
    const { container } = renderForm();
    choosePhoto(container);
    const plateInput = await screen.findByRole("textbox", {
      name: "车牌号码",
    });
    expect(plateInput).toHaveValue("辽A12345");
    fireEvent.click(screen.getByRole("button", { name: "删除照片" }));
    expect(plateInput).toHaveValue("");

    choosePhoto(container);
    await waitFor(() => expect(plateInput).toHaveValue("辽A12345"));
    fireEvent.change(plateInput, { target: { value: "粤B11111" } });
    fireEvent.click(screen.getByRole("button", { name: "删除照片" }));
    expect(plateInput).toHaveValue("粤B11111");
  });

  it("识别超时后压缩成功仍保留照片预览", async () => {
    let resolveCompression: (blob: Blob) => void = () => {};
    vi.mocked(compressPhoto).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCompression = resolve;
        }),
    );
    vi.useFakeTimers();
    try {
      const { container } = renderForm();
      choosePhoto(container);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(15000);
      });
      expect(screen.getByText("正在识别车牌…")).toBeInTheDocument();
      await act(async () => {
        resolveCompression(new Blob(["jpeg"], { type: "image/jpeg" }));
      });
      expect(screen.getByRole("img", { name: "车头照片" })).toBeInTheDocument();
      expect(recognizePlate).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it("压缩超时后提交登记时忽略迟到的图片", async () => {
    let resolveCompression: (blob: Blob) => void = () => {};
    vi.mocked(compressPhoto).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCompression = resolve;
        }),
    );
    vi.useFakeTimers();
    try {
      const { container } = renderForm();
      expandIdentity();
      fireEvent.change(screen.getByRole("textbox", { name: "车牌号码" }), {
        target: { value: "粤B12345" },
      });
      choosePhoto(container);
      expect(screen.getByRole("button", { name: "确认登记" })).toBeDisabled();
      await act(async () => {
        await vi.advanceTimersByTimeAsync(15000);
      });
      expect(screen.getByRole("button", { name: "确认登记" })).toBeEnabled();
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: "确认登记" }));
      });
      await act(async () => {
        resolveCompression(new Blob(["jpeg"], { type: "image/jpeg" }));
      });
      expect(screen.queryByRole("img", { name: "车头照片" })).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("识别成功自动规范化填入车牌并允许修改", async () => {
    vi.mocked(recognizePlate).mockResolvedValue("辽a·12345");
    const { container } = renderForm();
    choosePhoto(container);
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "车牌号码" })).toHaveValue(
        "辽A12345",
      ),
    );
    expect(screen.getByText("已自动填入，请核对")).toBeInTheDocument();
    expandIdentity();
    fireEvent.change(screen.getByRole("textbox", { name: "车牌号码" }), {
      target: { value: "粤B11111" },
    });
    expect(screen.getByRole("textbox", { name: "车牌号码" })).toHaveValue(
      "粤B11111",
    );
  });

  it("手动输入过车牌时只显示可点击的识别建议而不覆盖", async () => {
    let finish: (value: string | null) => void = () => {};
    vi.mocked(recognizePlate).mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    const { container } = renderForm();
    choosePhoto(container);
    expandIdentity();
    fireEvent.change(screen.getByRole("textbox", { name: "车牌号码" }), {
      target: { value: "京A88888" },
    });
    await waitFor(() => expect(recognizePlate).toHaveBeenCalledOnce());
    finish("辽A12345");
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "识别结果：辽A·12345，点这里填入" }),
      ).toBeInTheDocument(),
    );
    expect(screen.getByRole("textbox", { name: "车牌号码" })).toHaveValue(
      "京A88888",
    );
    fireEvent.click(
      screen.getByRole("button", { name: "识别结果：辽A·12345，点这里填入" }),
    );
    expect(screen.getByRole("textbox", { name: "车牌号码" })).toHaveValue(
      "辽A12345",
    );
    choosePhoto(container);
    await waitFor(() => expect(recognizePlate).toHaveBeenCalledTimes(2));
    await act(async () => finish("京A88888"));
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "车牌号码" })).toHaveValue(
        "京A88888",
      ),
    );
  });

  it("提交中的照片操作锁定，迟到识别不会修改已提交车牌", async () => {
    let finishRecognition: (value: string | null) => void = () => {};
    vi.mocked(recognizePlate).mockImplementation(
      () =>
        new Promise((resolve) => {
          finishRecognition = resolve;
        }),
    );
    action.mockImplementationOnce(() => new Promise(() => {}));
    const { container } = renderForm({ defaultLeasePlate: "粤B12345" });
    choosePhoto(container);
    await waitFor(() => expect(recognizePlate).toHaveBeenCalledOnce());

    fireEvent.click(screen.getByRole("button", { name: "确认登记" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /登记/ })).toBeDisabled(),
    );
    expect(screen.getByRole("button", { name: "拍照" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "重拍" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "删除照片" })).toBeDisabled();
    expect(container.querySelector('input[type="file"]')).toBeDisabled();
    await act(async () => finishRecognition("辽A88888"));
    expect(screen.getByRole("textbox", { name: "车牌号码" })).toHaveValue(
      "粤B12345",
    );
  });

  it("识别失败只显示手动输入提示，不弹失败对话框", async () => {
    vi.mocked(recognizePlate).mockResolvedValue(null);
    const { container } = renderForm();
    choosePhoto(container);
    await waitFor(() =>
      expect(
        screen.getByText("没认出来，可直接使用照片登记"),
      ).toBeInTheDocument(),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("未拍照登记成功后只携带车位与会话，不误报照片失败", async () => {
    renderForm(
      {},
      {
        success: "登记成功",
        successKey: "ok",
        result: {
          sessionId: "00000000-0000-4000-8000-000000000001",
          plate: "粤B12345",
          photoSaved: false,
        },
      },
    );
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        "/?done=checkin&slot=3&id=00000000-0000-4000-8000-000000000001",
      ),
    );
    expect(push.mock.calls[0][0]).not.toContain("粤B12345");
    expect(screen.queryByRole("button", { name: "撤销" })).toBeNull();
  });

  it("照片保存成功时返回链接不带 photo=0", async () => {
    renderForm(
      {},
      {
        result: {
          sessionId: "00000000-0000-4000-8000-000000000001",
          plate: "粤B12345",
          photoSaved: true,
        },
      },
    );
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        "/?done=checkin&slot=3&id=00000000-0000-4000-8000-000000000001",
      ),
    );
  });
});
