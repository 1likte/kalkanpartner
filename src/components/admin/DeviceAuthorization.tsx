"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, ShieldCheck, Smartphone } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";

interface DeviceAuthorizationProps {
  portalToken?: string;
}

export function DeviceAuthorization({
  portalToken = "",
}: DeviceAuthorizationProps) {
  const router = useRouter();
  const [deviceLabel, setDeviceLabel] = useState("my-device");
  const [deviceKey, setDeviceKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/device", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceLabel,
          deviceKey,
          portalToken,
        }),
      });

      const data = (await res.json()) as { status?: string; message?: string };
      if (res.ok && data.status === "ok") {
        router.refresh();
        return;
      }

      setError(data.message || "Cihaz yetkilendirme başarısız.");
    } catch {
      setError("Sunucuya bağlanırken hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-deep flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-surface p-8 sm:p-10 shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <BrandLogo variant="full" theme="dark" showDescriptor={false} />
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-900">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
            <span>Cihaz Yetkilendirme</span>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Yalnızca yetkili cihazlar (Telefon / iPad / Bilgisayar) Yönetim Paneline erişebilir.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-900"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="device-label"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-navy"
            >
              Cihaz Etiketi (örn. iphone, ipad, pc)
            </label>
            <div className="relative mt-2">
              <input
                id="device-label"
                type="text"
                maxLength={40}
                value={deviceLabel}
                onChange={(e) => setDeviceLabel(e.target.value)}
                className="block w-full rounded-lg border border-border-subtle bg-ivory/60 px-3.5 py-2.5 pl-10 text-sm text-ink focus:border-gold focus:bg-surface focus:outline-none focus:ring-2 focus:ring-gold/30"
                placeholder="my-device"
              />
              <Smartphone
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="device-key"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-navy"
            >
              Cihaz Anahtarı (DEVICE_LOCK_KEY)
            </label>
            <div className="relative mt-2">
              <input
                id="device-key"
                type={showKey ? "text" : "password"}
                required
                autoComplete="off"
                value={deviceKey}
                onChange={(e) => setDeviceKey(e.target.value)}
                className="block w-full rounded-lg border border-border-subtle bg-ivory/60 px-3.5 py-2.5 pl-10 pr-10 text-sm text-ink focus:border-gold focus:bg-surface focus:outline-none focus:ring-2 focus:ring-gold/30"
                placeholder="Sunucu DEVICE_LOCK_KEY değerini girin"
              />
              <KeyRound
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-dark"
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-muted hover:text-navy"
                aria-label={showKey ? "Anahtarı gizle" : "Anahtarı göster"}
              >
                {showKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-navy px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-navy-mid disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4 text-gold-light" />
            <span>{loading ? "Yetkilendiriliyor..." : "Bu Cihazı Yetkilendir"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
