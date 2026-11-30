import { connection } from "next/server";
import { PhoneOrderForm } from "@/components/admin/phone-order-form";
import { MenuProvider } from "@/components/order/menu-context";
import { getPublicMenu } from "@/server/public-menu";

/** Staff type in an order taken on the phone. The panel layout already checks the login. */
export default async function PhoneOrderPage() {
  await connection();
  const menu = await getPublicMenu();
  return (
    <MenuProvider menu={menu}>
      <PhoneOrderForm />
    </MenuProvider>
  );
}
