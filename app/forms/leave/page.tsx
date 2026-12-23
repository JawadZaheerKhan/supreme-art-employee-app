// Leave form lives at /forms/leave — re-uses the existing ApplyLeaveClient.
import { db } from "@/lib/db";
import { employees, leaveTypes } from "@/lib/schema";
import { asc, eq } from "drizzle-orm";
import ApplyLeaveClient from "@/app/leave/apply/ApplyLeaveClient";
import { isViewOnly } from "@/lib/pageGuard";
import { ViewOnlyNotice } from "@/components/MeProvider";

export const dynamic = "force-dynamic";

export default async function LeaveFormPage() {
  if (await isViewOnly("forms")) return <ViewOnlyNotice />;
  const [emps, types] = await Promise.all([
    db.select({
      id: employees.id, employeeId: employees.employeeId,
      firstName: employees.firstName, lastName: employees.lastName,
      designation: employees.designation, department: employees.department,
    }).from(employees).where(eq(employees.status, "active")).orderBy(asc(employees.firstName)),
    db.select().from(leaveTypes).orderBy(asc(leaveTypes.name)),
  ]);

  return (
    <div className="fade-up">
      <ApplyLeaveClient employees={emps} leaveTypes={types} />
    </div>
  );
}
