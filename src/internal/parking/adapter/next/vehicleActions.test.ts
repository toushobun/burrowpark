/** @vitest-environment node */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ValidationError } from "internal/shared/errors/appError";
import { sharedErrorMessages } from "internal/shared/errors/sharedErrorMessages";

import { parkingMessages } from "../../errors";
import { updateVehicleAction } from "./vehicleActions";

const mocks = vi.hoisted(() => ({
  createDependencies: vi.fn(),
  updatePresentVehicle: vi.fn(),
  revalidatePath: vi.fn(),
  logError: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("internal/shared/context/requestDependencies", () => ({
  createRequestDependencies: mocks.createDependencies,
}));
vi.mock("internal/container", () => ({
  createRequestContainer: () => ({
    parking: { updatePresentVehicle: mocks.updatePresentVehicle },
  }),
}));

const sessionId = "00000000-0000-4000-8000-000000000023";

function formData() {
  const data = new FormData();
  data.set("sessionId", sessionId);
  data.set("plate", "辽A12345");
  data.set("phone", "");
  return data;
}

describe("updateVehicleAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createDependencies.mockResolvedValue({
      getAuth: async () => ({
        isAuthenticated: true,
        userId: "family",
        email: null,
      }),
      logger: { error: mocks.logError },
    });
    mocks.updatePresentVehicle.mockResolvedValue(undefined);
  });

  it("成功后刷新地图、车位详情和记录页", async () => {
    const result = await updateVehicleAction({}, formData());
    expect(result).toMatchObject({ success: "已保存" });
    expect(mocks.updatePresentVehicle).toHaveBeenCalledWith(
      { sessionId, plate: "辽A12345", phone: "", photo: undefined },
      expect.any(Date),
    );
    expect(mocks.revalidatePath.mock.calls).toEqual([
      ["/"],
      ["/slots/[code]", "page"],
      ["/records"],
    ]);
  });

  it("业务错误直接显示安全文案，不刷新页面", async () => {
    mocks.updatePresentVehicle.mockRejectedValueOnce(
      new ValidationError("invalid_input", "车辆信息无效"),
    );
    expect(await updateVehicleAction({}, formData())).toMatchObject({
      error: "车辆信息无效",
    });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("未知错误不泄露原始消息", async () => {
    mocks.updatePresentVehicle.mockRejectedValueOnce(new Error("secret"));
    expect(await updateVehicleAction({}, formData())).toMatchObject({
      error: parkingMessages.unavailable,
    });
    expect(mocks.logError).toHaveBeenCalledOnce();
  });

  it("请求依赖创建失败返回认证不可用", async () => {
    mocks.createDependencies.mockRejectedValueOnce(new Error("secret"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect(await updateVehicleAction({}, formData())).toMatchObject({
        error: sharedErrorMessages.authUnavailable,
      });
      expect(mocks.updatePresentVehicle).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });
});
