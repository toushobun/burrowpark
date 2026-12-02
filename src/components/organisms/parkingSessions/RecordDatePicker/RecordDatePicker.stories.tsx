import Box from "@mui/material/Box";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { waitFor, within } from "storybook/test";
import { RecordDatePicker } from "./RecordDatePicker";

const meta = {
  title: "Organisms/ParkingSessions/RecordDatePicker",
  component: RecordDatePicker,
  args: {
    date: "2026-11-30",
    today: "2026-11-30",
    previousDate: "2026-11-29",
    nextDate: null,
  },
  decorators: [
    (Story) => (
      <Box sx={{ width: 390, maxWidth: "100%", p: 2 }}>
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof RecordDatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Today: Story = {};
export const Past: Story = {
  args: {
    date: "2026-11-18",
    previousDate: "2026-11-17",
    nextDate: "2026-11-19",
  },
};
function openCalendar(canvasElement: HTMLElement) {
  canvasElement.querySelector<HTMLButtonElement>("button")?.click();
}
export const CalendarOpen: Story = {
  play: ({ canvasElement }) => openCalendar(canvasElement),
};
export const MonthPickerOpen: Story = {
  play: async ({ canvasElement }) => {
    openCalendar(canvasElement);
    await waitFor(() => {
      const button =
        canvasElement.ownerDocument.querySelector<HTMLButtonElement>(
          'button[aria-label="选择年月 2026年11月"]',
        );
      if (!button) throw new Error("年月按钮未显示");
      button.click();
    });
  },
};

export const Navigating: Story = {
  args: Past.args,
  beforeEach: () => {
    let finish!: () => void;
    const pending = new Promise<void>((resolve) => {
      finish = resolve;
    });
    getRouter().push.mockImplementation(() => pending);
    return () => finish();
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole("button", { name: "后一天" }).click();
    await waitFor(() =>
      canvas.getByRole("progressbar", { name: "正在加载记录" }),
    );
  },
};
