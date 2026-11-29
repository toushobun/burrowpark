import Box from "@mui/material/Box";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import { photoPreview } from "../PlatePhotoInput/PlatePhotoInput.fixtures";
import { VehicleEditForm } from "./VehicleEditForm";
import { editableVehicleDetail } from "./VehicleEditForm.fixtures";

const meta = {
  component: VehicleEditForm,
  args: {
    detail: editableVehicleDetail,
    action: async () => ({}),
  },
  decorators: [
    (Story) => (
      <Box sx={{ maxWidth: "100%", px: 2, width: 393 }}>
        <Story />
      </Box>
    ),
  ],
  parameters: { layout: "fullscreen" },
  title: "Organisms/ParkingSessions/VehicleEditForm",
} satisfies Meta<typeof VehicleEditForm>;

export default meta;
type Story = StoryObj<typeof meta>;

const recognizedDetail = {
  ...editableVehicleDetail,
  presentVehicle: {
    ...editableVehicleDetail.presentVehicle!,
    plate: "辽A12345",
  },
};

export const WithoutPhoto: Story = {};
export const RecognizedPhoto: Story = {
  args: {
    detail: recognizedDetail,
    storyPhoto: { previewUrl: photoPreview, status: "filled" },
  },
};
export const ExistingPhoto: Story = {
  args: {
    detail: {
      ...recognizedDetail,
      presentVehicle: {
        ...recognizedDetail.presentVehicle,
        photoUrl: photoPreview,
      },
    },
  },
};
