import LeaveSettingsClient from "./LeaveSettingsClient";
import { isViewOnly } from "@/lib/pageGuard";
import { ViewOnlyNotice } from "@/components/MeProvider";

export const dynamic = "force-dynamic";

export default async function LeaveSettingsPage() {
  if (await isViewOnly("forms.settings")) return <ViewOnlyNotice />;
  return (
    <div className="fade-up">
      <LeaveSettingsClient />
    </div>
  );
}
