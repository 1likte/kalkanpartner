import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import {
  createPortalGateToken,
  getAdminEnvConfig,
  isAdminAuthenticated,
  isCurrentDeviceTrusted,
} from "@/lib/admin-auth";
import { isAdminTotpConfigured } from "@/lib/admin-totp";
import { DeviceAuthorization } from "@/components/admin/DeviceAuthorization";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const metadata: Metadata = {
  title: "Admin Panel | KALKAN PARTNER",
  robots: { index: false, follow: false },
};

async function AdminAuthGate() {
  await connection();

  const { configured, secret } = getAdminEnvConfig();
  const portalToken = configured ? createPortalGateToken(secret) : "";

  const device = await isCurrentDeviceTrusted();
  if (device.enabled && !device.trusted) {
    return <DeviceAuthorization portalToken={portalToken} />;
  }

  const authenticated = await isAdminAuthenticated();
  if (authenticated) {
    return <AdminDashboard />;
  }

  const totpRequired = isAdminTotpConfigured();
  return <AdminLogin totpRequired={totpRequired} portalToken={portalToken} />;
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-navy-deep flex items-center justify-center text-sm text-white/80">
          Yükleniyor...
        </div>
      }
    >
      <AdminAuthGate />
    </Suspense>
  );
}
