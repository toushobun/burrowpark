import Skeleton from "@mui/material/Skeleton";
import Stack from "@mui/material/Stack";

import { checkInText } from "config/checkInText";
import { CheckInHeader } from "organisms/parkingSessions/CheckInForm/CheckInForm";
import { PageShell } from "templates/layout/PageShell/PageShell";
import { designTokens } from "theme/designTokens";

const { primaryActionHeight, touchTargetMin } = designTokens.size;

export default function Loading() {
  return (
    <PageShell
      title={checkInText.title}
      headerContent={<CheckInHeader />}
      footer={<Skeleton variant="rounded" height={primaryActionHeight} />}
    >
      <Stack spacing={2} aria-busy="true">
        <Skeleton variant="rounded" height={primaryActionHeight * 2} />
        <Stack direction="row" spacing={1}>
          {[0, 1].map((index) => (
            <Skeleton
              key={index}
              variant="rounded"
              sx={{ flex: 1 }}
              height={touchTargetMin}
            />
          ))}
        </Stack>
        <Skeleton variant="rounded" height={touchTargetMin} />
        <Skeleton variant="rounded" height={primaryActionHeight} />
        <Skeleton variant="rounded" height={touchTargetMin} />
      </Stack>
    </PageShell>
  );
}
