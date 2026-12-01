// ROOT PATH: src/components/booking/BookingForm.tsx
// PATH: src/components/booking/BookingForm.tsx
'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { addDays, format, parseISO } from 'date-fns';
import {
  createBooking,
  type CreateBookingInput,
} from '@/app/actions/booking.actions';
import { validateCouponPublic } from '@/app/actions/coupon.actions';
import { normalizePhone, PHONE_HELP_TEXT } from '@/lib/utils/phone';
import type { BookableRoom } from '@/app/actions/room-type.actions';
import { footerContact } from '@/data/home';
import {
  buildHotelWhatsAppLink,
  toWhatsAppNumber,
} from '@/components/public/HotelWhatsAppButton';

interface BookingFormProps {
  mode: 'hotel' | 'package';
  targetId: string;
  targetName: string;
  startingPrice: number | null;
  // ROOM-05: optional so the existing package booking flow
  // (src/app/packages/[id]/book/page.tsx) is untouched.
  rooms?: BookableRoom[];
  preselectedRoomId?: string | null;
  // HOME-HOTEL-SEARCH-01: prefill from the dates/guests picked at
  // search time (homepage hero or /hotels search bar), instead of
  // making the visitor re-enter what they already chose.
  initialCheckInDate?: string;
  initialCheckOutDate?: string;
  initialNumGuests?: number;
  // COUPON-01: needed to preview a vendor-scoped coupon correctly.
  // Optional — when the caller doesn't pass it, a vendor-scoped coupon
  // will simply fail its live preview here (shows "not valid for this
  // hotel or package"); this never affects what's actually charged,
  // since createBooking() always re-resolves the real vendor id
  // server-side and re-validates from scratch regardless of what this
  // preview showed. See coupon.actions.ts's resolveCouponForBooking.
  vendorId?: string | null;
}

function formatPrice(price: number | null): string {
  if (price == null) return '—';

  return price.toLocaleString('en-IN');
}

function getTodayDateString(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

function getNextDateString(dateString: string): string {
  if (!dateString) return '';

  return format(addDays(parseISO(dateString), 1), 'yyyy-MM-dd');
}

export default function BookingForm({
  mode,
  targetId,
  targetName,
  startingPrice,
  rooms = [],
  preselectedRoomId = null,
  initialCheckInDate = '',
  initialCheckOutDate = '',
  initialNumGuests = 1,
  vendorId = null,
}: BookingFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // COUPON-01
  const [couponInput, setCouponInput] = useState('');
  const [couponApplied, setCouponApplied] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);
  const [isCheckingCoupon, startCouponTransition] = useTransition();

  const [checkInDate, setCheckInDate] = useState(initialCheckInDate);
  const [checkOutDate, setCheckOutDate] = useState(initialCheckOutDate);
  const [travelDate, setTravelDate] = useState('');
  const [numGuests, setNumGuests] = useState(initialNumGuests);

  // Booking contact (CONTACT-03): the name/phone the hotel should use.
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');

  const [roomId, setRoomId] = useState<string>(
    preselectedRoomId && rooms.some((r) => r.id === preselectedRoomId)
      ? preselectedRoomId
      : ''
  );

  const selectedRoom = rooms.find((r) => r.id === roomId) ?? null;
  const displayPrice = selectedRoom ? selectedRoom.price : startingPrice;

  const payableAfterCoupon =
    couponApplied && displayPrice != null
      ? Math.max(0, displayPrice - couponApplied.discountAmount)
      : null;

  function handleApplyCoupon() {
    setCouponMessage(null);

    if (!couponInput.trim()) {
      setCouponMessage('Enter a coupon code.');
      return;
    }

    startCouponTransition(async () => {
      const result = await validateCouponPublic({
        code: couponInput,
        vendorId,
        subtotal: displayPrice ?? 0,
      });

      if (!result.valid) {
        setCouponApplied(null);
        setCouponMessage(result.reason);
        return;
      }

      setCouponApplied({ code: result.code, discountAmount: result.discountAmount });
      setCouponMessage(`Coupon applied — you save ₹${formatPrice(result.discountAmount)}.`);
    });
  }

  function handleRemoveCoupon() {
    setCouponApplied(null);
    setCouponInput('');
    setCouponMessage(null);
  }

  const today = getTodayDateString();
  const minimumCheckOutDate = getNextDateString(checkInDate);

  function handleCheckInChange(value: string) {
    setCheckInDate(value);

    /*
     * A hotel stay must contain at least one night.
     * If the currently selected checkout date becomes invalid
     * after changing check-in, clear it.
     */
    if (checkOutDate && value && checkOutDate <= value) {
      setCheckOutDate('');
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (mode === 'hotel') {
      if (rooms.length > 0 && !roomId) {
        setError('Please select a room.');
        return;
      }

      if (!checkInDate || !checkOutDate) {
        setError(
          'Please select both check-in and check-out dates.'
        );
        return;
      }

      if (checkOutDate <= checkInDate) {
        setError(
          'Check-out must be at least one day after check-in.'
        );
        return;
      }
    }

    if (mode === 'package' && !travelDate) {
      setError('Please select a travel date.');
      return;
    }

    if (numGuests < 1) {
      setError('Number of guests must be at least 1.');
      return;
    }

    // CONTACT-03: name + phone are required for every booking — this is the
    // booking-time contact the hotel/admin notification actually uses, not
    // the (possibly stale, or a different person's) profile on file.
    if (!guestName.trim() || !guestPhone.trim()) {
      setError('Please enter the name and phone number for this booking.');
      return;
    }

    // PHONE-01: no country code needed (+91 is assumed); other countries start with +.
    if (!normalizePhone(guestPhone).valid) {
      setError(
        'Enter a valid 10-digit mobile number. For another country, start with + and the country code.'
      );
      return;
    }

    const input: CreateBookingInput = {
      booking_type: mode,
      hotel_id: mode === 'hotel' ? targetId : null,
      package_id: mode === 'package' ? targetId : null,
      // ROOM-05: only sent for hotel bookings, and only when the visitor
      // actually picked a room — createBooking falls back to
      // hotel.starting_price when this is null, same as before.
      room_id: mode === 'hotel' && roomId ? roomId : null,
      check_in_date: mode === 'hotel' ? checkInDate : null,
      check_out_date: mode === 'hotel' ? checkOutDate : null,
      travel_date: mode === 'package' ? travelDate : null,
      num_guests: numGuests,
      // CONTACT-03: booking contact. No email is collected — the signed-in
      // user's email is already on file (GOLIVE-06: no guest checkout).
      guest_name: guestName.trim(),
      guest_email: null,
      guest_phone: guestPhone.trim(),
      // COUPON-01: only the code is sent — createBooking() re-validates
      // and re-computes the discount itself, ignoring any amount shown
      // here in the preview.
      coupon_code: couponApplied ? couponApplied.code : null,
    };

    startTransition(async () => {
      try {
        const booking = await createBooking(input);

        // router.refresh() removed: it was invalidating and re-fetching
        // the *current* (booking form) route's data immediately before
        // navigating away from it via router.push(), which is a wasted
        // round trip — the destination page already fetches its own
        // fresh data on navigation as a Server Component.
        router.push(`/dashboard/bookings?created=${booking.id}`);
      } catch (err) {
        // Session expired while the form was open: send them to log in and
        // bring them straight back to this page (room/dates preserved).
        if (err instanceof Error && err.message.includes('UNAUTHENTICATED')) {
          router.push(
            `/login?redirectTo=${encodeURIComponent(
              window.location.pathname + window.location.search
            )}`
          );
          return;
        }

        // In production Next.js replaces the text of an error thrown by a
        // server action with a generic "Server Components render" message,
        // so the visitor would see something meaningless. Show a helpful
        // one instead (most common cause: the room is not open for those
        // dates), and the real message whenever it does come through.
        const raw = err instanceof Error ? err.message : '';
        const masked = raw === '' || raw.includes('Server Components render');
        setError(
          masked
            ? 'We could not complete this booking for the selected room and dates. The room may not be open for these dates — please try different dates or another room, or message us on WhatsApp and we will help.'
            : raw
        );
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-md space-y-5 rounded-2xl border border-deep/15 bg-white p-6"
    >
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {error}
          {mode === 'hotel' && (
            <a
              href={buildHotelWhatsAppLink({
                number: toWhatsAppNumber(footerContact.supportPhone),
                hotelName: targetName,
                slug: targetName,
                checkin: checkInDate || null,
                checkout: checkOutDate || null,
                guests: String(numGuests),
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 block font-semibold underline"
            >
              Message us on WhatsApp
            </a>
          )}
        </div>
      )}

      <div>
        <p className="text-[11px] text-ink/45">
          {mode === 'hotel' ? 'Per night' : 'Starting price'}
        </p>

        <p className="mt-1 font-display text-2xl text-orange">
          ₹{formatPrice(displayPrice)}
        </p>

        <p className="mt-1 text-[13px] text-ink/60">
          {targetName}
        </p>

        {payableAfterCoupon != null && (
          <p className="mt-1 text-[13px] font-semibold text-green-700">
            Payable after coupon: ₹{formatPrice(payableAfterCoupon)}
          </p>
        )}
      </div>

      <div>
        {couponApplied ? (
          <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-3.5 py-2.5">
            <p className="text-[13px] font-semibold text-green-700">
              {couponApplied.code} applied
            </p>
            <button
              type="button"
              onClick={handleRemoveCoupon}
              className="focus-ring text-[12px] font-semibold text-green-700 underline"
            >
              Remove
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Coupon code"
              className={`${inputClass} uppercase`}
            />
            <button
              type="button"
              onClick={handleApplyCoupon}
              disabled={isCheckingCoupon}
              className="focus-ring shrink-0 rounded-xl border border-deep/15 px-4 text-[13px] font-semibold text-deep transition hover:bg-mist disabled:opacity-50"
            >
              {isCheckingCoupon ? 'Checking...' : 'Apply'}
            </button>
          </div>
        )}

        {couponMessage && (
          <p
            className={`mt-1.5 text-[12px] ${
              couponApplied ? 'text-green-700' : 'text-red-600'
            }`}
          >
            {couponMessage}
          </p>
        )}
      </div>

      {mode === 'hotel' && rooms.length > 0 && (
        <Field label="Room" required>
          <select
            required
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            className={inputClass}
          >
            <option value="" disabled>
              Select a room
            </option>
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.room_name} — ₹{formatPrice(room.price)}/night
              </option>
            ))}
          </select>
        </Field>
      )}

      {mode === 'hotel' ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Check-in" required>
            <input
              type="date"
              required
              min={today}
              value={checkInDate}
              onChange={(e) =>
                handleCheckInChange(e.target.value)
              }
              className={inputClass}
            />
          </Field>

          <Field label="Check-out" required>
            <input
              type="date"
              required
              min={minimumCheckOutDate || today}
              value={checkOutDate}
              onChange={(e) =>
                setCheckOutDate(e.target.value)
              }
              disabled={!checkInDate}
              className={`${inputClass} ${
                !checkInDate
                  ? 'cursor-not-allowed opacity-60'
                  : ''
              }`}
            />

            {!checkInDate && (
              <p className="mt-1 text-[11px] text-ink/45">
                Select your check-in date first.
              </p>
            )}
          </Field>
        </div>
      ) : (
        <Field label="Travel date" required>
          <input
            type="date"
            required
            min={today}
            value={travelDate}
            onChange={(e) =>
              setTravelDate(e.target.value)
            }
            className={inputClass}
          />
        </Field>
      )}

      <Field label="Number of guests" required>
        <input
          type="number"
          required
          min={1}
          value={numGuests}
          onChange={(e) =>
            setNumGuests(Number(e.target.value))
          }
          className={inputClass}
        />
      </Field>

      {/* CONTACT-03: name + phone are captured for every booking — this is
          what the hotel/admin notification uses to reach the actual guest,
          so it's asked here rather than silently reused from the profile. */}
      <div className="space-y-5 border-t border-deep/10 pt-5">
        <p className="text-[13px] font-semibold text-deep">
          Booking contact
        </p>

        <Field label="Full name" required>
          <input
            type="text"
            required
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            className={inputClass}
          />
        </Field>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field label="Mobile number" required>
            <div className="flex items-stretch gap-2">
              {!/^\s*(\+|00)/.test(guestPhone) && (
                <span className="flex items-center rounded-xl border border-deep/15 bg-mist px-3 text-sm font-semibold text-deep">
                  +91
                </span>
              )}
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="98765 43210"
                className={`${inputClass} min-w-0 flex-1`}
              />
            </div>
          </Field>
        </div>

        <p className="text-[11px] text-ink/45">
          We&apos;ll use this name and number to reach you about this booking.{' '}
          {PHONE_HELP_TEXT}
        </p>
      </div>

      <div className="pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="focus-ring w-full rounded-xl bg-deep py-2.5 text-center font-heading text-[13px] font-semibold text-cream transition hover:bg-deep-2 disabled:opacity-50"
        >
          {isPending ? 'Booking...' : 'Confirm Booking'}
        </button>

        <p className="mt-2 text-center text-[11px] text-ink/45">
          Payment is not required to place this booking.
        </p>
      </div>
    </form>
  );
}

const inputClass =
  'focus-ring w-full rounded-xl border border-deep/15 px-3.5 py-2.5 text-[14px] text-deep outline-none transition focus:border-deep/40';

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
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
    </div>
  );
    }


