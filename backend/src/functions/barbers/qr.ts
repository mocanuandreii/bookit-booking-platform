import { APIGatewayProxyHandler } from 'aws-lambda';
import { PutCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { v4 as uuid } from 'uuid';
import QRCode from 'qrcode';
import { db, TABLE } from '../../shared/dynamodb';
import { ok, badRequest, forbidden, serverError } from '../../shared/response';
import { callerBarberId } from '../../shared/auth';

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const barberId = event.pathParameters?.barberId;
    if (!barberId) return badRequest('barberId lipsa');
    if (callerBarberId(event) !== barberId) return forbidden('Acces interzis la acest frizer');

    // Cauta QR existent
    const existing = await db.send(new GetCommand({
      TableName: TABLE,
      Key: { PK: `BARBER#${barberId}`, SK: 'QR' },
    }));

    if (existing.Item) {
      const qrDataUrl = await QRCode.toDataURL(existing.Item.qrUrl);
      return ok({ ...existing.Item, qrDataUrl });
    }

    // Genereaza QR nou
    const qrToken = uuid();
    const appBaseUrl = process.env.APP_BASE_URL ?? 'https://rezervari.app';
    const qrUrl = `${appBaseUrl}/join/${qrToken}`;

    await Promise.all([
      // Salveaza pe barber
      db.send(new PutCommand({
        TableName: TABLE,
        Item: {
          PK: `BARBER#${barberId}`,
          SK: 'QR',
          barberId,
          qrToken,
          qrUrl,
          generatedAt: new Date().toISOString(),
        },
      })),
      // Salveaza lookup QR -> barberId
      db.send(new PutCommand({
        TableName: TABLE,
        Item: {
          PK: `QR#${qrToken}`,
          SK: 'METADATA',
          barberId,
          qrToken,
          createdAt: new Date().toISOString(),
        },
      })),
    ]);

    const qrDataUrl = await QRCode.toDataURL(qrUrl);
    return ok({ barberId, qrToken, qrUrl, qrDataUrl });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Eroare interna';
    return serverError(message);
  }
};
