import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("internal/plateRecognition", () => ({
  recognizePlate: vi.fn(),
  preloadPlateModels: vi.fn(),
  isPlateModelsReady: vi.fn(),
}));
vi.mock("../PlatePhotoInput/compressPhoto", () => ({ compressPhoto: vi.fn() }));

import type { SlotDetail } from "internal/parking";
import type { ActionState } from "types/actions";
import {
  choosePhoto,
  resetPlatePhotoMocks,
} from "../PlatePhotoInput/platePhotoTestHelpers";
import { VehicleEditForm } from "./VehicleEditForm";
import { editableVehicleDetail } from "./VehicleEditForm.fixtures";

const action = vi.fn(
  async (_state: ActionState, _data: FormData): Promise<ActionState> => ({}),
);

function renderForm(
  overrides: Partial<NonNullable<SlotDetail["presentVehicle"]>> = {},
) {
  return render(
    <VehicleEditForm
      action={action}
      detail={{
        ...editableVehicleDetail,
        presentVehicle: {
          ...editableVehicleDetail.presentVehicle!,
          ...overrides,
        },
      }}
    />,
  );
}

describe("VehicleEditForm", () => {
  beforeEach(() => {
    action.mockClear();
    resetPlatePhotoMocks();
  });

  it("预填车牌和手机号", () => {
    renderForm({ plate: "辽A12345" });
    expect(screen.getByRole("textbox", { name: "车牌号码" })).toHaveValue(
      "辽A12345",
    );
    expect(screen.getByRole("textbox", { name: "手机号" })).toHaveValue(
      "13812345678",
    );
    expect(
      screen.getByRole("button", { name: "拍车牌照片" }),
    ).toBeInTheDocument();
  });

  it("三项全空时提示且不提交", async () => {
    renderForm();
    fireEvent.change(screen.getByRole("textbox", { name: "手机号" }), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "车牌、手机号、照片至少留一项",
      ),
    );
    expect(action).not.toHaveBeenCalled();
  });

  it("已有照片时显示预览和重拍，不显示删除按钮", () => {
    renderForm({ photoUrl: "https://example.com/photo.jpg" });
    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      "https://example.com/photo.jpg",
    );
    expect(screen.getByRole("button", { name: "重拍" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "删除照片" })).toBeNull();
  });

  it("保留旧照片时可以清空车牌和手机号，不提交新照片", async () => {
    renderForm({
      plate: "辽A12345",
      photoUrl: "https://example.com/photo.jpg",
    });
    fireEvent.change(screen.getByRole("textbox", { name: "车牌号码" }), {
      target: { value: "" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "手机号" }), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    const data = action.mock.calls[0][1];
    expect(data.get("plate")).toBe("");
    expect(data.get("phone")).toBe("");
    expect(data.has("photo")).toBe(false);
  });

  it("保存新照片时表单包含 JPEG 文件", async () => {
    const { container } = renderForm();
    choosePhoto(container);
    await waitFor(() => expect(screen.getByRole("img")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "保存" }));
    await waitFor(() => expect(action).toHaveBeenCalledOnce());
    expect(action.mock.calls[0][1].get("photo")).toBeInstanceOf(Blob);
  });
});
