import Link from "next/link";
import EmployeeForm from "@/components/EmployeeForm";
import { employeeFieldAccess } from "@/lib/employeeAccess";
import { isViewOnly } from "@/lib/pageGuard";
import { ViewOnlyNotice } from "@/components/MeProvider";

export const dynamic = "force-dynamic";

export default async function NewEmployeePage() {
  if (await isViewOnly("employees.add")) return <ViewOnlyNotice />;
  const access = await employeeFieldAccess();
  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <Link href="/employees" className="btn btn-sm btn-back">← Back to Employees</Link>
      </div>
      <EmployeeForm mode="create" hide={{ salary: !access.editSalary, banking: !access.editBanking }} />
    </div>
  );
}
