import { checkInAction } from "internal/parking/adapter/next/checkInActions";
import { loadCheckInForm } from "internal/parking/adapter/next/loadCheckInForm";
import { CheckInForm } from "organisms/parkingSessions/CheckInForm/CheckInForm";

export default async function CheckInPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const form = await loadCheckInForm(code, new Date());

  return <CheckInForm action={checkInAction} form={form} />;
}
