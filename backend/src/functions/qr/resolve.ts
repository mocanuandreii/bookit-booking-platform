import { APIGatewayProxyHandler } from 'aws-lambda';
import { GetCommand } from '@aws-sdk/lib-dynamodb';
import { db, TABLE } from '../../shared/dynamodb';
import { ok, notFound, badRequest, serverError } from '../../shared/response';

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const qrToken = event.pathParameters?.qrToken;
    if (!qrToken) return badRequest('qrToken lipsa');

    const result = await db.send(new GetCommand({
      TableName: TABLE,
      Key: { PK: `QR#${qrToken}`, SK: 'METADATA' },
    }));

    if (!result.Item) return notFound('QR code invalid');

    const barberId = result.Item.barberId as string;

    // Ia si profilul frizerului
    const barberResult = await db.send(new GetCommand({
      TableName: TABLE,
      Key: { PK: `BARBER#${barberId}`, SK: 'PROFILE' },
    }));

    if (!barberResult.Item) return notFound('Frizer negasit');

    const { name } = barberResult.Item;

    return ok({ barberId, barberName: name, qrToken });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Eroare interna';
    return serverError(message);
  }
};
