import { APIGatewayProxyHandler } from 'aws-lambda';
import { GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { db, TABLE } from '../../shared/dynamodb';
import { ok, badRequest, forbidden, serverError } from '../../shared/response';
import { callerBarberId } from '../../shared/auth';

function generateSlots(date: string, schedule: {
  workDays: number[];
  startHour: string;
  endHour: string;
  slotDuration: number;
  breakStart?: string;
  breakEnd?: string;
}): string[] {
  const dayOfWeek = new Date(date).getDay();
  if (!schedule.workDays.includes(dayOfWeek)) return [];

  const slots: string[] = [];
  const [startH, startM] = schedule.startHour.split(':').map(Number);
  const [endH, endM] = schedule.endHour.split(':').map(Number);
  const breakStart = schedule.breakStart ? schedule.breakStart.split(':').map(Number) : null;
  const breakEnd = schedule.breakEnd ? schedule.breakEnd.split(':').map(Number) : null;

  let current = startH * 60 + startM;
  const end = endH * 60 + endM;

  while (current + schedule.slotDuration <= end) {
    const h = Math.floor(current / 60).toString().padStart(2, '0');
    const m = (current % 60).toString().padStart(2, '0');
    const timeStr = `${h}:${m}`;

    // Skip pauza
    if (breakStart && breakEnd) {
      const bStart = breakStart[0] * 60 + breakStart[1];
      const bEnd = breakEnd[0] * 60 + breakEnd[1];
      if (current >= bStart && current < bEnd) {
        current += schedule.slotDuration;
        continue;
      }
    }

    slots.push(timeStr);
    current += schedule.slotDuration;
  }

  return slots;
}

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const barberId = event.pathParameters?.barberId;
    const date = event.queryStringParameters?.date;

    if (!barberId) return badRequest('barberId lipsa');
    if (!date) return badRequest('query param ?date=YYYY-MM-DD este obligatoriu');
    if (callerBarberId(event) !== barberId) return forbidden('Poti vedea doar sloturile frizerului tau');

    // Ia orarul frizerului
    const scheduleResult = await db.send(new GetCommand({
      TableName: TABLE,
      Key: { PK: `BARBER#${barberId}`, SK: 'SCHEDULE' },
    }));

    if (!scheduleResult.Item) return badRequest('Frizerul nu are orar configurat');

    const schedule = scheduleResult.Item as {
      workDays: number[];
      startHour: string;
      endHour: string;
      slotDuration: number;
      breakStart?: string;
      breakEnd?: string;
    };

    const allSlots = generateSlots(date, schedule);

    // Ia sloturile rezervate
    const bookedResult = await db.send(new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
      ExpressionAttributeValues: {
        ':pk': `BARBER#${barberId}`,
        ':prefix': `SLOT#${date}#`,
      },
    }));

    const bookedTimes = new Set(
      (bookedResult.Items ?? [])
        .filter(i => i.status === 'BOOKED')
        .map(i => i.time as string)
    );

    const slots = allSlots.map(time => ({
      time,
      status: bookedTimes.has(time) ? 'BOOKED' : 'AVAILABLE',
    }));

    return ok({ date, slots });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Eroare interna';
    return serverError(message);
  }
};
