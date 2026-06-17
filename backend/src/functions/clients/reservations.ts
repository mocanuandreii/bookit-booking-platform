import { APIGatewayProxyHandler } from 'aws-lambda';
import { QueryCommand } from '@aws-sdk/lib-dynamodb';
import { db, TABLE } from '../../shared/dynamodb';
import { ok, badRequest, forbidden, serverError } from '../../shared/response';
import { callerClientId } from '../../shared/auth';

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const clientId = event.pathParameters?.clientId;
    if (!clientId) return badRequest('clientId lipsa');
    if (callerClientId(event) !== clientId) return forbidden('Acces interzis la acest client');

    const result = await db.send(new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
      ExpressionAttributeValues: {
        ':pk': `CLIENT#${clientId}`,
        ':prefix': 'RESERVATION#',
      },
    }));

    return ok({ reservations: result.Items ?? [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Eroare interna';
    return serverError(message);
  }
};
