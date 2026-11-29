/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Building2,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type { PartnerLogoItem, PartnerLogosSettings } from "@/lib/cms";

interface PartnerLogosManagerProps {
  value: PartnerLogosSettings;
  onChange: (next: PartnerLogosSettings) => void;
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_WIDTH = 560;
const MAX_HEIGHT = 240;

function isSafeImageSrc(src: string): boolean {
  return /^(https?:\/\/|\/|data:image\/(png|jpeg|jpg|webp);base64,)/i.test(
    src.trim()
  );
}

/**
 * Resizes an uploaded logo image on an off-screen canvas so overrides stay compact.
 */
function resizeLogoToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Dosya okunamadı."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Görsel dosyası geçersiz."));
      img.onload = () => {
        const scale = Math.min(
          1,
          MAX_WIDTH / Math.max(1, img.width),
          MAX_HEIGHT / Math.max(1, img.height)
        );
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Tarayıcı görsel işleme desteği bulunamadı."));
          return;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const preserveAlpha =
          file.type === "image/png" || file.type === "image/webp";
        const out = preserveAlpha
          ? canvas.toDataURL("image/png")
          : canvas.toDataURL("image/jpeg", 0.88);
        resolve(out);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function PartnerLogosManager({
  value,
  onChange,
}: PartnerLogosManagerProps) {
  const [uploadError, setUploadError] = useState<string>("");

  const updateField = <K extends keyof PartnerLogosSettings>(
    key: K,
    fieldValue: PartnerLogosSettings[K]
  ) => {
    onChange({ ...value, [key]: fieldValue });
  };

  const updateItem = (idx: number, patch: Partial<PartnerLogoItem>) => {
    const next = [...value.items];
    next[idx] = { ...next[idx], ...patch };
    updateField("items", next);
  };

  const handleAdd = () => {
    const nextItem: PartnerLogoItem = {
      id: `partner-${Date.now()}`,
      name: "",
      subtitle: "",
      logoUrl: "",
      websiteUrl: "",
      showNameWithLogo: true,
      active: true,
    };
    onChange({
      ...value,
      enabled: true,
      items: [...value.items, nextItem],
    });
  };

  const handleMove = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= value.items.length) return;
    const next = [...value.items];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    updateField("items", next);
  };

  const handleDelete = (idx: number) => {
    updateField(
      "items",
      value.items.filter((_, i) => i !== idx)
    );
  };

  const handleFileChange = async (idx: number, file?: File | null) => {
    setUploadError("");
    if (!file) return;
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      setUploadError(
        "Yalnızca PNG, JPG veya WEBP formatında logo yükleyebilirsiniz."
      );
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError("Logo dosyası en fazla 5 MB olabilir.");
      return;
    }
    try {
      const dataUrl = await resizeLogoToDataUrl(file);
      updateItem(idx, { logoUrl: dataUrl });
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Logo işlenirken hata oluştu."
      );
    }
  };

  const previewItems = value.items.filter(
    (item) =>
      item.active &&
      (item.name.trim().length > 0 || item.logoUrl.trim().length > 0)
  );

  return (
    <div className="space-y-6">
      {/* Legal Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <p>
          <strong>Hukuki Hatırlatma:</strong> Resmî kurum logoları (ör.
          Arbeitsagentur, IHK, FOSA, HWK, Finanzamt) veya üçüncü taraf şirket
          logoları yalnızca ilgili kurumdan <strong>yazılı logo kullanım izni</strong>{" "}
          alındıktan sonra eklenmelidir. Varsayılan olarak sitede izinsiz hiçbir
          üçüncü taraf logosu veya kurum adı gösterilmez.
        </p>
      </div>

      {uploadError && (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs font-medium text-red-900">
          {uploadError}
        </div>
      )}

      {/* Visibility & Heading Controls */}
      <div className="rounded-xl border border-border-subtle bg-ivory p-5 space-y-4">
        <h2 className="text-sm font-semibold text-navy">
          Görünüm & Bölüm Başlıkları
        </h2>

        <div className="flex flex-col gap-3">
          <label className="inline-flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={value.enabled}
              onChange={(e) => updateField("enabled", e.target.checked)}
              className="h-4 w-4 rounded border-border-subtle text-navy focus:ring-gold"
            />
            <span className="text-xs sm:text-sm font-semibold text-navy">
              Ana sayfada Kurum / Firma Logo Şeridini Göster
            </span>
          </label>

          <label className="inline-flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={value.replaceHeroPillars}
              onChange={(e) =>
                updateField("replaceHeroPillars", e.target.checked)
              }
              className="h-4 w-4 rounded border-border-subtle text-navy focus:ring-gold"
            />
            <span className="text-xs sm:text-sm font-medium text-ink">
              Alt şeritte 4 bilgi kartı (Standort / Märkte...) yerine sadece Kurum &amp; Firma Logolarını göster
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-navy">
              Almanca Şerit Başlığı (DE)
            </label>
            <input
              type="text"
              value={value.titleDe}
              onChange={(e) => updateField("titleDe", e.target.value)}
              className="block w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs sm:text-sm text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-navy">
              Türkçe Şerit Başlığı (TR)
            </label>
            <input
              type="text"
              value={value.titleTr}
              onChange={(e) => updateField("titleTr", e.target.value)}
              className="block w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs sm:text-sm text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-navy">
              İngilizce Şerit Başlığı (EN)
            </label>
            <input
              type="text"
              value={value.titleEn}
              onChange={(e) => updateField("titleEn", e.target.value)}
              className="block w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-xs sm:text-sm text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
            />
          </div>
        </div>
      </div>

      {/* Live Preview */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
            Ana Sayfa Canlı Önizleme
          </h2>
          <span className="text-[11px] text-muted">
            {value.enabled
              ? `${previewItems.length} aktif öğe`
              : "Şerit şu an kapalı"}
          </span>
        </div>
        <div className="overflow-hidden rounded-xl border border-border-subtle bg-slate-800/90 pt-4">
          {value.titleTr.trim() && (
            <p className="px-4 pb-2.5 text-xs font-semibold uppercase tracking-[0.22em] text-gold-light">
              {value.titleTr}
            </p>
          )}
          <div className="border-t border-gold/25 bg-navy-deep p-4 sm:p-5">
            {previewItems.length === 0 ? (
              <p className="text-xs text-white/65 italic">
                Henüz aktif firma/kurum eklenmedi. Aşağıdan logo veya isim
                ekleyip şeridi aktifleştirdiğinizde ana sayfanın alt kısmında
                görünecektir.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-4">
                {previewItems.map((item) => {
                  const safeLogo = isSafeImageSrc(item.logoUrl)
                    ? item.logoUrl.trim()
                    : "";
                  return (
                    <div
                      key={item.id}
                      className="inline-flex min-w-[145px] flex-col items-center justify-center gap-1 rounded-xl border border-white/40 bg-white px-4 py-2 text-center text-navy shadow-md sm:min-w-[170px]"
                    >
                      {safeLogo && (
                        <img
                          src={safeLogo}
                          alt={item.name || "Partner"}
                          className="h-10 w-auto max-w-[175px] object-contain sm:h-11"
                        />
                      )}
                      {(!safeLogo || item.showNameWithLogo) &&
                        item.name.trim() && (
                          <div className="space-y-0.5">
                            <p
                              className={
                                safeLogo
                                  ? "text-xs font-semibold leading-tight text-navy sm:text-[13px]"
                                  : "text-sm font-semibold leading-tight text-navy sm:text-base"
                              }
                            >
                              {item.name}
                            </p>
                            {item.subtitle.trim() && (
                              <p
                                className={
                                  safeLogo
                                    ? "text-[11px] leading-tight text-muted"
                                    : "text-xs leading-tight text-muted"
                                }
                              >
                                {item.subtitle}
                              </p>
                            )}
                          </div>
                        )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Item List */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-navy">
            Kayıtlı Kurum & Firma Listesi ({value.items.length})
          </h2>
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-navy-mid"
          >
            <Plus className="h-3.5 w-3.5 text-gold-light" />
            <span>+ Yeni Firma / Kurum Ekle</span>
          </button>
        </div>

        {value.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-subtle bg-ivory/60 p-8 text-center">
            <Building2 className="mx-auto h-8 w-8 text-muted" />
            <p className="mt-2 text-xs font-medium text-navy">
              Liste şu anda boş.
            </p>
            <p className="mt-1 text-xs text-muted">
              Yazılı kullanım izni aldığınız kurum veya iş ortağı firmaları
              eklemek için yukarıdaki butona tıklayın.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {value.items.map((item, idx) => {
              const safeLogo = isSafeImageSrc(item.logoUrl)
                ? item.logoUrl.trim()
                : "";
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-border-subtle bg-ivory p-5 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-navy">
                      #{idx + 1}{" "}
                      {item.name.trim()
                        ? `· ${item.name.trim()}`
                        : "· Yeni Kurum / Firma"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleMove(idx, -1)}
                        disabled={idx === 0}
                        className="rounded border border-border-subtle bg-surface p-1.5 text-muted hover:text-navy disabled:opacity-40"
                        title="Yukarı taşı"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 1)}
                        disabled={idx === value.items.length - 1}
                        className="rounded border border-border-subtle bg-surface p-1.5 text-muted hover:text-navy disabled:opacity-40"
                        title="Aşağı taşı"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(idx)}
                        className="rounded border border-red-200 bg-surface p-1.5 text-red-700 hover:bg-red-50"
                        title="Sil"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-navy">
                        Firma / Kurum Adı
                      </label>
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) =>
                          updateItem(idx, { name: e.target.value })
                        }
                        placeholder="Örn: Partner GmbH veya Yetkili Kurum Adı"
                        className="block w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-navy">
                        Alt Etiket (opsiyonel)
                      </label>
                      <input
                        type="text"
                        value={item.subtitle}
                        onChange={(e) =>
                          updateItem(idx, { subtitle: e.target.value })
                        }
                        placeholder="İş Ortağı / Kurum"
                        className="block w-full rounded-lg border border-border-subtle bg-surface px-3 py-2 text-sm text-ink focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
                      />
                    </div>
                  </div>

                  {/* Logo Upload + URL */}
                  <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-navy/25 bg-ivory px-3 py-2 text-xs font-semibold text-navy transition-colors hover:border-gold">
                          <Upload className="h-3.5 w-3.5 text-gold-dark" />
                          <span>Bilgisayardan Logo Yükle (PNG/JPG/WEBP)</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              void handleFileChange(idx, file);
                              e.target.value = "";
                            }}
                            className="sr-only"
                          />
                        </label>
                        {item.logoUrl && (
                          <button
                            type="button"
                            onClick={() => updateItem(idx, { logoUrl: "" })}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Logoyu Kaldır</span>
                          </button>
                        )}
                      </div>

                      {safeLogo && (
                        <div className="rounded-md border border-border-subtle bg-white p-2">
                          <img
                            src={safeLogo}
                            alt={item.name || "Logo önizleme"}
                            className="h-9 w-auto max-w-[140px] object-contain"
                          />
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-navy">
                          Logo Görsel URL&apos;si (/images/... veya https://...)
                        </label>
                        <input
                          type="text"
                          value={
                            item.logoUrl.startsWith("data:")
                              ? "[Yüklü Logo Dosyası]"
                              : item.logoUrl
                          }
                          onChange={(e) => {
                            if (e.target.value !== "[Yüklü Logo Dosyası]") {
                              updateItem(idx, { logoUrl: e.target.value });
                            }
                          }}
                          placeholder="https://... veya yukarıdan dosya yükleyin"
                          className="block w-full rounded-lg border border-border-subtle bg-ivory px-3 py-2 text-xs sm:text-sm text-ink focus:border-gold focus:bg-surface focus:outline-none focus:ring-2 focus:ring-gold/30"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs font-semibold text-navy">
                          Web Sitesi Linki (opsiyonel, https://...)
                        </label>
                        <input
                          type="url"
                          value={item.websiteUrl}
                          onChange={(e) =>
                            updateItem(idx, { websiteUrl: e.target.value })
                          }
                          placeholder="https://..."
                          className="block w-full rounded-lg border border-border-subtle bg-ivory px-3 py-2 text-xs sm:text-sm text-ink focus:border-gold focus:bg-surface focus:outline-none focus:ring-2 focus:ring-gold/30"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-6 pt-1">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.showNameWithLogo}
                        onChange={(e) =>
                          updateItem(idx, {
                            showNameWithLogo: e.target.checked,
                          })
                        }
                        className="h-4 w-4 rounded border-border-subtle text-navy focus:ring-gold"
                      />
                      <span className="text-xs font-semibold text-navy">
                        Logonun altında ismi de göster
                      </span>
                    </label>

                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.active}
                        onChange={(e) =>
                          updateItem(idx, { active: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-border-subtle text-navy focus:ring-gold"
                      />
                      <span className="text-xs font-semibold text-navy">
                        Sitede Göster (Aktif)
                      </span>
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
