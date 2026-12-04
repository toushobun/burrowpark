import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";

import { DayStepper } from "./DayStepper";

const meta = {
  component: DayStepper,
  title: "Molecules/Forms/DayStepper",
  args: { min: 1, max: 30, value: "1", onChange: () => {} },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    return <DayStepper {...args} value={value} onChange={setValue} />;
  },
} satisfies Meta<typeof DayStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Maximum: Story = { args: { value: "30" } };
