import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { employees, activityLog } from "@/lib/schema";
import { desc, eq } from "drizzle-orm";
import ActivityFeed from "@/components/ActivityFeed";

export const dynamic = "force-dynamic";

export default async function EmployeeTimelinePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const empId = parseInt(id);

  const [emp] = await db.select({
    id: employees.id,
    employeeId: employees.employeeId,
    firstName: employees.firstName,
    lastName: employees.lastName,
    designation: employees.designation,
    department: employees.department,
  }).from(employees).where(eq(employees.id, empId));
  if (!emp) notFound();

  const rows = await db.select().from(activityLog)
    .where(eq(activityLog.employeeId, empId))
    .orderBy(desc(activityLog.createdAt))
    .limit(200);

  return (
    <div className="fade-up">
      <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, gap: 14, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <Link href={`/employees/${emp.id}`} className="btn btn-sm btn-back">← Back to Profile</Link>
          <span style={{ fontSize: 14 }}><b>{emp.firstName} {emp.lastName}</b> <span style={{ color: "#888" }}>· {emp.employeeId} · {emp.designation || "—"}</span></span>
        </div>
        <Link href="/reports/activity" className="btn">🗂 Full Activity Log</Link>
      </div>

      <div className="card">
        <ActivityFeed rows={rows} />
      </div>
    </div>
  );
}
