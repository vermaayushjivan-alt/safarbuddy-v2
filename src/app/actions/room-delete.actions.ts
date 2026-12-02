'use server';

// ROOT PATH: src/app/actions/room-delete.actions.ts
// ROOMDEL-01 — safe "Delete room" for the admin room list.
//   * Soft delete only (sets hotel_rooms.deleted_at) — past bookings keep
//     their room reference and nothing is erased.
//   * Refused while the room still has a pending/confirmed booking whose
//     check-out is today or later; that room should be set Inactive instead,
//     or the booking cancelled first.
//   * The room must belong to the hotel in the URL (no cross-hotel deletes).

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireRole } from '@/lib/auth/session';
import { runAction, type ActionResult } from '@/lib/actions/action-result';
import { RoomTypeRepository } from '@/lib/repositories/room-type.repository';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function deleteRoomTypeSafeAdmin(
  hotelId: string,
  roomId: string
): Promise<ActionResult<boolean>> {
  return runAction(async () => {
    await requireRole(['admin', 'super_admin']);

    if (!UUID.test(hotelId) || !UUID.test(roomId)) {
      throw new Error('Invalid room.');
    }

    const supabase = await createClient();
    const repo = new RoomTypeRepository(supabase);

    const room = await repo.getRoomTypeById(roomId);
    if (!room || room.hotel_id !== hotelId) {
      throw new Error('Room not found for this hotel.');
    }

    const today = new Date().toISOString().slice(0, 10);
    const { count, error: bookingError } = await supabase
      .from('bookings')
      .select('id', { count: 'exact', head: true })
      .eq('room_id', roomId)
      .in('booking_status', ['pending', 'confirmed'])
      .gte('check_out_date', today);

    if (bookingError) {
      throw new Error(`Could not check bookings for this room: ${bookingError.message}`);
    }
    if ((count ?? 0) > 0) {
      throw new Error(
        `This room has ${count} upcoming booking(s), so it cannot be deleted. Set it to Inactive instead, or cancel those bookings first.`
      );
    }

    try {
      await repo.deleteRoomType(roomId);
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      if (message.toLowerCase().includes('deleted_at')) {
        throw new Error(
          'Delete needs one database update first (migration 045 \u2014 adds hotel_rooms.deleted_at). Run it in Supabase and try again.'
        );
      }
      throw error;
    }

    revalidatePath(`/admin/hotels/${hotelId}/rooms`);
    return true;
  });
}
