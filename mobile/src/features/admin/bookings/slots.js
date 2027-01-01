import { SCHEDULE_SLOTS_DEFINITION, SLOT_COUNT } from '@/data/initialData';
import { formatTime12 } from '@/lib/dateUtils';
import { slotRate } from '@/lib/pricing';

/** The slot definitions with the admin's prices (falls back to the built-in schedule). */
export const getSlotList = (pricing) => (pricing?.slotPrices?.length === SLOT_COUNT ? pricing.slotPrices : SCHEDULE_SLOTS_DEFINITION);

/**
 * The slots of one play date: each definition plus its active (non-cancelled) booking and the
 * price for that day (weekend rule and discount applied).
 */
export function buildDaySlots(bookings, pricing, date) {
    return getSlotList(pricing).map(def => {
        const booking = bookings.find(b => b.date === date && Number(b.slotNumber) === Number(def.slotNumber) && b.paymentStatus !== 'cancelled');
        return { ...def, booking, price: slotRate(pricing, date, def).price };
    });
}

/** "18:00" -> "06:00 PM" */
export const slotStartLabel = (startTime) => formatTime12(startTime);
