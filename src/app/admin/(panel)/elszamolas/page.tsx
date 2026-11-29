import { connection } from "next/server";
import { redirect } from "next/navigation";
import { SettlementView } from "@/components/admin/settlement-view";
import { localDate } from "@/lib/stats";
import { currentStaff } from "@/server/admin-auth";

export default async function SettlementPage() {
  await connection();
  if ((await currentStaff())?.role !== "admin") redirect("/admin");
  return <SettlementView today={localDate(new Date(), "Europe/Budapest")} />;
}
