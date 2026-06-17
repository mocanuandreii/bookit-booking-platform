export type ReservationStatus = 'CONFIRMED' | 'CANCELLED';
export type SlotStatus = 'AVAILABLE' | 'BOOKED';

export interface Slot {
  barberId: string;
  date: string;   // "2026-03-04"
  time: string;   // "09:00"
  status: SlotStatus;
  clientId?: string;
  reservationId?: string;
}

export interface Reservation {
  reservationId: string;
  clientId: string;
  barberId: string;
  date: string;
  time: string;
  status: ReservationStatus;
  createdAt: string;
}
