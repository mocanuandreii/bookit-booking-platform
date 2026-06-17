export interface Barber {
  barberId: string;
  name: string;
  phone: string;
  email: string;
  cognitoSub: string;
  createdAt: string;
}

export interface BarberSchedule {
  barberId: string;
  workDays: number[]; // 0=Sun, 1=Mon, ..., 6=Sat
  startHour: string;  // "09:00"
  endHour: string;    // "18:00"
  slotDuration: number; // minutes: 30, 45, 60
  breakStart?: string; // "13:00"
  breakEnd?: string;   // "14:00"
}

export interface BarberQR {
  barberId: string;
  qrToken: string;
  qrUrl: string;
  generatedAt: string;
}
