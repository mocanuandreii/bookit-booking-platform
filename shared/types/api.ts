export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface RegisterBarberRequest {
  name: string;
  phone: string;
  email: string;
  password: string;
}

export interface RegisterClientRequest {
  name: string;
  phone: string;
  email: string;
  password: string;
  qrToken: string;
}

export interface UpdateScheduleRequest {
  workDays: number[];
  startHour: string;
  endHour: string;
  slotDuration: number;
  breakStart?: string;
  breakEnd?: string;
}

export interface CreateReservationRequest {
  barberId: string;
  date: string;
  time: string;
}
