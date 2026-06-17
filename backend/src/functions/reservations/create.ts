import { APIGatewayProxyHandler } from 'aws-lambda';
import { PutCommand, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { v4 as uuid } from 'uuid';
import { db, TABLE } from '../../shared/dynamodb';
import { ok, badRequest, serverError, notFound } from '../../shared/response';
import { sendSms } from '../../shared/sns';

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const body = JSON.parse(event.body ?? '{}');
    const { barberId, date, time } = body;

    if (!barberId || !date || !time) {
      return badRequest('barberId, date si time sunt obligatorii');
    }

    // Verifica slotul - trebuie sa fie AVAILABLE
    const slotKey = { PK: `BARBER#${barberId}`, SK: `SLOT#${date}#${time}` };
    const slotResult = await db.send(new GetCommand({ TableName: TABLE, Key: slotKey }));

    if (slotResult.Item?.status === 'BOOKED') {
      return badRequest('Slotul este deja rezervat');
    }

    // Ia clientId din token Cognito
    const cognitoSub = event.requestContext.authorizer?.claims?.sub as string;
    if (!cognitoSub) return badRequest('Autentificare invalida');

    // Cauta clientul dupa cognitoSub folosind GSI
    const { QueryCommand } = await import('@aws-sdk/lib-dynamodb');
    const clientResult = await db.send(new QueryCommand({
      TableName: TABLE,
      IndexName: 'cognitoSub-index',
      KeyConditionExpression: 'cognitoSub = :sub',
      ExpressionAttributeValues: { ':sub': cognitoSub },
    }));

    if (!clientResult.Items?.length) return notFound('Client negasit');
    const client = clientResult.Items[0];
    const clientId = client.clientId as string;

    const reservationId = uuid();
    const now = new Date().toISOString();

    // Marcheaza slotul ca BOOKED + salveaza rezervarea
    await Promise.all([
      db.send(new PutCommand({
        TableName: TABLE,
        Item: {
          PK: `BARBER#${barberId}`,
          SK: `SLOT#${date}#${time}`,
          barberId,
          date,
          time,
          status: 'BOOKED',
          clientId,
          reservationId,
        },
      })),
      db.send(new PutCommand({
        TableName: TABLE,
        Item: {
          PK: `CLIENT#${clientId}`,
          SK: `RESERVATION#${reservationId}`,
          reservationId,
          clientId,
          barberId,
          date,
          time,
          status: 'CONFIRMED',
          createdAt: now,
        },
      })),
    ]);

    // Ia datele pentru SMS
    const [barberResult] = await Promise.all([
      db.send(new GetCommand({ TableName: TABLE, Key: { PK: `BARBER#${barberId}`, SK: 'PROFILE' } })),
    ]);

    const barber = barberResult.Item;
    if (barber && client) {
      await Promise.allSettled([
        sendSms(barber.phone, `Rezervare noua: ${client.name}, ${date} ora ${time}`),
        sendSms(client.phone, `Rezervare confirmata la ${barber.name}, ${date} ora ${time}`),
      ]);
    }

    return ok({ reservationId, barberId, clientId, date, time, status: 'CONFIRMED' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Eroare interna';
    return serverError(message);
  }
};
