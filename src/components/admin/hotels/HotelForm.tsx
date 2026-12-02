"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  createHotelAdmin,
  updateHotelAdmin,
  type HotelInput,
} from "@/app/actions/hotel.actions";
import { getAllVendorsForDropdown } from "@/app/actions/vendor.actions";
import { resolveMapsLink } from "@/app/actions/map-link.actions";
import {
  formatKm,
  getNearbyAyodhyaLandmarks,
} from "@/lib/geo/ayodhya-landmarks";
import type { HotelRecord } from "@/lib/repositories/hotel.repository";
import { slugify } from "@/lib/utils/format";

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "suspended", label: "Suspended" },
] as const;

interface HotelFormProps {
  mode: "create" | "edit";
  hotel?: HotelRecord;
}

export function HotelForm({ mode, hotel }: HotelFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // MAPLINK-01: paste a Google Maps link -> coordinates
  const [mapsLink, setMapsLink] = useState("");
  const [resolving, setResolving] = useState(false);
  const [mapsMsg, setMapsMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Vendor dropdown state
  const [vendors, setVendors] = useState<
    { id: string; vendor_name: string }[]
  >([]);
  const [vendorsLoading, setVendorsLoading] = useState(true);
  const [vendorsError, setVendorsError] = useState<string | null>(null);

  // Tracks whether the admin has manually typed into the Slug field.
  // Until they do, the slug auto-follows the hotel name (canonicalized)
  // so a URL-safe slug is the default rather than something staff has to
  // remember to format correctly by hand. Existing hotels (edit mode)
  // already have a slug, so auto-following is off from the start —
  // editing the name shouldn't silently change a live hotel's URL.
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(
    mode === "edit"
  );

  const [form, setForm] = useState<HotelInput>({
    hotel_name: hotel?.hotel_name ?? "",
    slug: hotel?.slug ?? "",
    description: hotel?.description ?? "",
    city: hotel?.city ?? "",
    state: hotel?.state ?? "",
    country: hotel?.country ?? "",
    address: hotel?.address ?? "",
    latitude: hotel?.latitude ?? undefined,
    longitude: hotel?.longitude ?? undefined,
    star_rating: hotel?.star_rating ?? undefined,
    starting_price: hotel?.starting_price ?? undefined,
    is_featured: hotel?.is_featured ?? false,

    // Supabase hotels_status_check allows only:
    // pending | active | inactive | suspended
    //
    // New hotels start as pending.
    // Existing hotels preserve their current DB status.
    status: hotel?.status ?? "pending",

    // vendor_id is nullable in the database.
    vendor_id: hotel?.vendor_id ?? "",

    // CONTACT-01: booking-notification contact details. If the hotel is
    // vendor-linked, the vendor's business_email/business_phone can
    // still be used as a fallback — this is the hotel's own contact,
    // for standalone hotels or to override the vendor's.
    phone: hotel?.phone ?? "",
    email: hotel?.email ?? "",
    website: hotel?.website ?? "",
  });

  // Load vendor list on mount.
  useEffect(() => {
    let active = true;

    async function loadVendors() {
      try {
        const data = await getAllVendorsForDropdown();

        if (active) {
          setVendors(data);
        }
      } catch (err) {
        if (active) {
          setVendorsError(
            err instanceof Error
              ? err.message
              : "Failed to load vendors"
          );
        }
      } finally {
        if (active) {
          setVendorsLoading(false);
        }
      }
    }

    loadVendors();

    return () => {
      active = false;
    };
  }, []);

  function handleChange<K extends keyof HotelInput>(
    key: K,
    value: HotelInput[K]
  ) {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  async function handleResolveMapsLink() {
    setMapsMsg(null);
    setResolving(true);
    try {
      const result = await resolveMapsLink(mapsLink);
      if (result.success) {
        setForm((prev) => ({
          ...prev,
          latitude: result.data.lat,
          longitude: result.data.lng,
        }));
        setMapsMsg({
          ok: true,
          text: `Location set: ${result.data.lat}, ${result.data.lng}. Remember to press Save.`,
        });
      } else {
        setMapsMsg({ ok: false, text: result.error });
      }
    } catch (err) {
      setMapsMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Could not read that link.",
      });
    } finally {
      setResolving(false);
    }
  }

  const nearbyPreview = getNearbyAyodhyaLandmarks(form.latitude, form.longitude);
  const hasCoords =
    typeof form.latitude === "number" && typeof form.longitude === "number";

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result =
        mode === "create"
          ? await createHotelAdmin(form)
          : hotel
            ? await updateHotelAdmin(hotel.id, form)
            : null;

      if (!result) {
        setError("Unable to save hotel.");
        return;
      }

      if (!result.success) {
        setError(result.error);
        return;
      }

      router.push("/admin/hotels");
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-2xl space-y-5"
    >
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {error}
        </div>
      )}

      <Field label="Hotel Name" required>
        <input
          type="text"
          required
          value={form.hotel_name}
          onChange={(e) => {
            const value = e.target.value;
            handleChange("hotel_name", value);
            if (!slugManuallyEdited) {
              handleChange("slug", slugify(value));
            }
          }}
          className={inputClass}
        />
      </Field>

      <Field
        label="Slug"
        required
        hint="Used in the public hotel URL. Auto-generated from the hotel name — edit only if you need a different one."
      >
        <input
          type="text"
          required
          value={form.slug}
          onChange={(e) => {
            setSlugManuallyEdited(true);
            handleChange("slug", e.target.value);
          }}
          className={inputClass}
        />
      </Field>

      <Field label="Description">
        <textarea
          value={form.description ?? ""}
          onChange={(e) =>
            handleChange("description", e.target.value)
          }
          rows={4}
          className={inputClass}
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="City">
          <input
            type="text"
            value={form.city ?? ""}
            onChange={(e) =>
              handleChange("city", e.target.value)
            }
            className={inputClass}
          />
        </Field>

        <Field label="State">
          <input
            type="text"
            value={form.state ?? ""}
            onChange={(e) =>
              handleChange("state", e.target.value)
            }
            className={inputClass}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Country">
          <input
            type="text"
            value={form.country ?? ""}
            onChange={(e) =>
              handleChange("country", e.target.value)
            }
            className={inputClass}
          />
        </Field>

        <Field label="Address">
          <input
            type="text"
            value={form.address ?? ""}
            onChange={(e) =>
              handleChange("address", e.target.value)
            }
            className={inputClass}
          />
        </Field>
      </div>

      <div className="space-y-3 rounded-2xl border border-deep/15 bg-white p-4">
        <Field
          label="Google Maps link"
          hint="Open the hotel in Google Maps → Share → Copy link, paste it here and tap Get location. Latitude and longitude fill automatically."
        >
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="url"
              placeholder="https://maps.app.goo.gl/..."
              value={mapsLink}
              onChange={(e) => setMapsLink(e.target.value)}
              className={inputClass}
            />
            <button
              type="button"
              onClick={handleResolveMapsLink}
              disabled={resolving || mapsLink.trim() === ""}
              className="focus-ring shrink-0 rounded-xl bg-deep px-4 py-2.5 font-heading text-[13px] font-semibold text-cream transition hover:bg-deep-2 disabled:opacity-50"
            >
              {resolving ? "Getting\u2026" : "Get location"}
            </button>
          </div>
        </Field>

        {mapsMsg && (
          <p
            className={`text-[13px] ${mapsMsg.ok ? "text-green-700" : "text-red-600"}`}
            role={mapsMsg.ok ? "status" : "alert"}
          >
            {mapsMsg.text}
          </p>
        )}

        {hasCoords && (
          <div className="rounded-xl bg-mist-2 p-3 text-[13px] text-deep">
            <p className="font-semibold">
              Pinned at {form.latitude}, {form.longitude}{" "}
              <a
                href={`https://www.google.com/maps?q=${form.latitude},${form.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-1 font-normal underline"
              >
                Check on Google Maps
              </a>
            </p>
            {nearbyPreview.length > 0 ? (
              <ul className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                {nearbyPreview.map((l) => (
                  <li key={l.name} className="flex justify-between gap-3">
                    <span>{l.name}</span>
                    <span className="shrink-0 whitespace-nowrap font-semibold">{formatKm(l.km)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-ink/60">
                This location is outside the Ayodhya area, so the &quot;Nearby places in
                Ayodhya&quot; block will not be shown for this hotel.
              </p>
            )}
            <p className="mt-2 text-[12px] text-ink/50">
              Distances to temples are worked out automatically from this location (straight-line,
              approximate). There is nothing to type for them.
            </p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Latitude">
          <input
            type="number"
            step="any"
            value={form.latitude ?? ""}
            onChange={(e) =>
              handleChange(
                "latitude",
                e.target.value === ""
                  ? undefined
                  : Number(e.target.value)
              )
            }
            className={inputClass}
          />
        </Field>

        <Field label="Longitude">
          <input
            type="number"
            step="any"
            value={form.longitude ?? ""}
            onChange={(e) =>
              handleChange(
                "longitude",
                e.target.value === ""
                  ? undefined
                  : Number(e.target.value)
              )
            }
            className={inputClass}
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="Star Rating">
          <input
            type="number"
            min={0}
            max={5}
            step="0.1"
            value={form.star_rating ?? ""}
            onChange={(e) =>
              handleChange(
                "star_rating",
                e.target.value === ""
                  ? undefined
                  : Number(e.target.value)
              )
            }
            className={inputClass}
          />
        </Field>

        <Field label="Starting Price (₹)">
          <input
            type="number"
            min={0}
            value={form.starting_price ?? ""}
            onChange={(e) =>
              handleChange(
                "starting_price",
                e.target.value === ""
                  ? undefined
                  : Number(e.target.value)
              )
            }
            className={inputClass}
          />
        </Field>
      </div>

      <Field label="Status">
        <select
          value={form.status}
          onChange={(e) => {
            const value = e.target.value;

            if (
              value === "pending" ||
              value === "active" ||
              value === "inactive" ||
              value === "suspended"
            ) {
              handleChange("status", value);
            }
          }}
          className={inputClass}
        >
          {STATUS_OPTIONS.map((option) => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>
      </Field>

      {/* Vendor selector — admin selects by name,
          UUID is submitted internally. */}
      <Field label="Vendor">
        {vendorsLoading ? (
          <p className="text-[13px] text-ink/50">
            Loading vendors…
          </p>
        ) : vendorsError ? (
          <p className="text-[13px] text-red-600">
            {vendorsError}
          </p>
        ) : (
          <select
            value={form.vendor_id ?? ""}
            onChange={(e) =>
              handleChange(
                "vendor_id",
                e.target.value === ""
                  ? null
                  : e.target.value
              )
            }
            className={inputClass}
          >
            <option value="">— No vendor —</option>

            {vendors.map((vendor) => (
              <option
                key={vendor.id}
                value={vendor.id}
              >
                {vendor.vendor_name}
              </option>
            ))}
          </select>
        )}

        <p className="mt-1 text-[12px] text-ink/45">
          Select the vendor that owns or manages this hotel.
        </p>
      </Field>

      {/* CONTACT-01: booking-notification contact details. Kept
          separate from the Vendor field above — a vendor's own
          business_email/business_phone (VENDOR-01) still applies as a
          fallback when this hotel has no vendor, but any hotel can
          also set its own contact directly here. */}
      <div className="rounded-xl border border-deep/10 bg-mist/30 p-4">
        <p className="mb-3 text-[13px] font-medium text-deep">
          Contact Details
        </p>
        <p className="mb-4 text-[12px] text-ink/45">
          Used to notify this property about new bookings (email,
          dashboard, and WhatsApp). If left blank and this hotel is
          linked to a vendor, the vendor&apos;s contact details are
          used instead.
        </p>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Phone">
            <input
              type="tel"
              value={form.phone ?? ""}
              onChange={(e) =>
                handleChange("phone", e.target.value)
              }
              placeholder="+91 98765 43210"
              className={inputClass}
            />
          </Field>

          <Field label="Email">
            <input
              type="email"
              value={form.email ?? ""}
              onChange={(e) =>
                handleChange("email", e.target.value)
              }
              placeholder="bookings@example.com"
              className={inputClass}
            />
          </Field>
        </div>

        <div className="mt-4">
          <Field label="Website">
            <input
              type="url"
              value={form.website ?? ""}
              onChange={(e) =>
                handleChange("website", e.target.value)
              }
              placeholder="https://example.com"
              className={inputClass}
            />
          </Field>
        </div>
      </div>

      <label className="flex items-center gap-2 text-[13px] text-deep">
        <input
          type="checkbox"
          checked={form.is_featured ?? false}
          onChange={(e) =>
            handleChange(
              "is_featured",
              e.target.checked
            )
          }
          className="h-4 w-4 rounded border-deep/30"
        />

        Featured on homepage
      </label>

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={isPending || vendorsLoading}
          className="focus-ring rounded-xl bg-deep px-5 py-2.5 font-heading text-[13px] font-semibold text-cream transition hover:bg-deep-2 disabled:opacity-50"
        >
          {isPending
            ? "Saving..."
            : mode === "create"
              ? "Create Hotel"
              : "Save Changes"}
        </button>

        <button
          type="button"
          disabled={isPending}
          onClick={() => router.push("/admin/hotels")}
          className="focus-ring rounded-xl border border-deep/15 px-5 py-2.5 font-heading text-[13px] font-semibold text-deep transition hover:bg-mist disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

const inputClass =
  "focus-ring w-full rounded-xl border border-deep/15 px-3.5 py-2.5 text-[14px] text-deep outline-none transition focus:border-deep/40";

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block font-heading text-[13px] font-semibold text-deep">
        {label}
        {required && (
          <span className="text-orange"> *</span>
        )}
      </label>

      {children}
      {hint && <p className="mt-1 text-[12px] text-ink/45">{hint}</p>}
    </div>
  );
}
