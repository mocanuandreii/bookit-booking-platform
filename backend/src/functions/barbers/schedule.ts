import { APIGatewayProxyHandler } from 'aws-lambda';
import { PutCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { db, TABLE } from '../../shared/dynamodb';
import { ok, badRequest, forbidden, serverError } from '../../shared/response';
import { callerBarberId } from '../../shared/auth';

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const barberId = event.pathParameters?.barberId;
    if (!barberId) return badRequest('barberId lipsa');
    if (callerBarberId(event) !== barberId) return forbidden('Acces interzis la acest frizer');

    const body = JSON.parse(event.body ?? '{}');
    const { workDays, startHour, endHour, slotDuration, breakStart, breakEnd } = body;

    if (!workDays || !startHour || !endHour || !slotDuration) {
      return badRequest('workDays, startHour, endHour si slotDuration sunt obligatorii');
    }

    await db.send(new PutCommand({
      TableName: TABLE,
      Item: {
        PK: `BARBER#${barberId}`,
        SK: 'SCHEDULE',
        barberId,
        workDays,
        startHour,
        endHour,
        slotDuration,
        ...(breakStart && { breakStart }),
        ...(breakEnd && { breakEnd }),
        updatedAt: new Date().toISOString(),
      },
    }));

    return ok({ message: 'Orar salvat cu succes' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Eroare interna';
    return serverError(message);
  }
};
