'use client';

// ROOT PATH: src/components/admin/hotels/DeleteRoomButton.tsx
// ROOMDEL-01 — "Delete" button for a room in the admin room list. Asks for
// confirmation, shows the server's reason if deletion is refused (e.g. the
// room has upcoming bookings), and refreshes the list on success.

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { deleteRoomTypeSafeAdmin } from '@/app/actions/room-delete.actions';

export default function DeleteRoomButton({
  hotelId,
  roomId,
  roomName,
}: {
  hotelId: string;
  roomId: string;
  roomName: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onClick() {
    setError(null);
    const ok = window.confirm(
      `Delete room "${roomName}"?\n\nIt will disappear from the hotel page and from booking. Past bookings are not affected.`
    );
    if (!ok) return;

    startTransition(async () => {
      const result = await deleteRoomTypeSafeAdmin(hotelId, roomId);
      if (result.success) {
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className="px-3 py-1.5 text-xs font-medium border border-red-300 rounded text-red-700 hover:bg-red-50 disabled:opacity-50"
      >
        {pending ? 'Deleting…' : 'Delete'}
      </button>
      {error && (
        <p className="max-w-xs text-right text-[11px] leading-snug text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
