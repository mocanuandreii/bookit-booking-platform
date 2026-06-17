import { APIGatewayProxyHandler } from 'aws-lambda';
import { QueryCommand, UpdateCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { db, TABLE } from '../../shared/dynamodb';
import { ok, badRequest, serverError, notFound } from '../../shared/response';
import { sendSms } from '../../shared/sns';

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const reservationId = event.pathParameters?.reservationId;
    if (!reservationId) return badRequest('reservationId lipsa');

    const cognitoSub = event.requestContext.authorizer?.claims?.sub as string;
    if (!cognitoSub) return badRequest('Autentificare invalida');

    // Cauta clientul
    const clientResult = await db.send(new QueryCommand({
      TableName: TABLE,
      IndexName: 'cognitoSub-index',
      KeyConditionExpression: 'cognitoSub = :sub',
      ExpressionAttributeValues: { ':sub': cognitoSub },
    }));

    if (!clientResult.Items?.length) return notFound('Client negasit');
    const client = clientResult.Items[0];
    const clientId = client.clientId as string;

    // Cauta rezervarea
    const reservationResult = await db.send(new GetCommand({
      TableName: TABLE,
      Key: { PK: `CLIENT#${clientId}`, SK: `RESERVATION#${reservationId}` },
    }));

    if (!reservationResult.Item) return notFound('Rezervare negasita');
    const reservation = reservationResult.Item;

    if (reservation.status === 'CANCELLED') return badRequest('Rezervarea e deja anulata');

    const { barberId, date, time } = reservation;

    await Promise.all([
      // Actualizeaza statusul rezervarii
      db.send(new UpdateCommand({
        TableName: TABLE,
        Key: { PK: `CLIENT#${clientId}`, SK: `RESERVATION#${reservationId}` },
        UpdateExpression: 'SET #s = :cancelled',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: { ':cancelled': 'CANCELLED' },
      })),
      // Elibereaza slotul
      db.send(new UpdateCommand({
        TableName: TABLE,
        Key: { PK: `BARBER#${barberId}`, SK: `SLOT#${date}#${time}` },
        UpdateExpression: 'SET #s = :available REMOVE clientId, reservationId',
        ExpressionAttributeNames: { '#s': 'status' },
        ExpressionAttributeValues: { ':available': 'AVAILABLE' },
      })),
    ]);

    // SMS notificare
    const barberResult = await db.send(new GetCommand({
      TableName: TABLE,
      Key: { PK: `BARBER#${barberId}`, SK: 'PROFILE' },
    }));

    const barber = barberResult.Item;
    if (barber && client) {
      await Promise.allSettled([
        sendSms(barber.phone, `Rezervare anulata: ${client.name}, ${date} ora ${time}`),
        sendSms(client.phone as string, `Rezervarea ta la ${barber.name}, ${date} ora ${time} a fost anulata.`),
      ]);
    }

    return ok({ message: 'Rezervare anulata cu succes' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Eroare interna';
    return serverError(message);
  }
};
