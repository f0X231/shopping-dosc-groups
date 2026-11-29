import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CustomerPasswordForm, ProfileForm } from "@/components/customer/AccountForms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { getCustomerProfile } from "@/lib/queries/customer";
import { formatThaiDate } from "@/lib/utils";

export const metadata: Metadata = { title: "โปรไฟล์" };

export default async function ProfilePage() {
  const me = await getCurrentCustomer();
  if (!me) redirect("/shopping/login?callbackUrl=%2Fshopping%2Faccount%2Fprofile");
  const profile = await getCustomerProfile(me.id);
  if (!profile) redirect("/shopping/login");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">โปรไฟล์</h1>
      <Card>
        <CardHeader>
          <CardTitle>ข้อมูลส่วนตัว</CardTitle>
          <p className="text-xs text-muted-foreground">
            อีเมล {profile.email} · สมาชิกตั้งแต่ {formatThaiDate(profile.createdAt)}
            {profile.googleId ? " · เชื่อมต่อ Google แล้ว" : ""}
          </p>
        </CardHeader>
        <CardContent>
          <ProfileForm initial={{ name: profile.name, phone: profile.phone ?? "", isSubscribed: profile.isSubscribed }} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{profile.passwordHash ? "เปลี่ยนรหัสผ่าน" : "ตั้งรหัสผ่าน"}</CardTitle>
        </CardHeader>
        <CardContent>
          <CustomerPasswordForm hasPassword={Boolean(profile.passwordHash)} />
        </CardContent>
      </Card>
    </div>
  );
}
