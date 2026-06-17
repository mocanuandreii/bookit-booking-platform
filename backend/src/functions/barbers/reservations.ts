import { APIGatewayProxyHandler } from 'aws-lambda';
import { QueryCommand } from '@aws-sdk/lib-dynamodb';
import { db, TABLE } from '../../shared/dynamodb';
import { ok, badRequest, forbidden, serverError } from '../../shared/response';
import { callerBarberId } from '../../shared/auth';

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const barberId = event.pathParameters?.barberId;
    if (!barberId) return badRequest('barberId lipsa');
    if (callerBarberId(event) !== barberId) return forbidden('Acces interzis la acest frizer');

    const date = event.queryStringParameters?.date;

    let keyCondition = 'PK = :pk AND begins_with(SK, :prefix)';
    const exprValues: Record<string, string> = {
      ':pk': `BARBER#${barberId}`,
      ':prefix': date ? `SLOT#${date}#` : 'SLOT#',
    };

    const result = await db.send(new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: keyCondition,
      FilterExpression: '#s = :booked',
      ExpressionAttributeNames: { '#s': 'status' },
      ExpressionAttributeValues: { ...exprValues, ':booked': 'BOOKED' },
    }));

    return ok({ reservations: result.Items ?? [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Eroare interna';
    return serverError(message);
  }
};
