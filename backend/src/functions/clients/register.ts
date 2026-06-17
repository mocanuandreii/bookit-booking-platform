import { APIGatewayProxyHandler } from 'aws-lambda';
import { PutCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import { CognitoIdentityProviderClient, SignUpCommand } from '@aws-sdk/client-cognito-identity-provider';
import { v4 as uuid } from 'uuid';
import { db, TABLE } from '../../shared/dynamodb';
import { ok, badRequest, serverError, notFound } from '../../shared/response';

const cognito = new CognitoIdentityProviderClient({ region: process.env.REGION });

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const body = JSON.parse(event.body ?? '{}');
    const { name, phone, email, password, qrToken } = body;

    if (!name || !phone || !email || !password || !qrToken) {
      return badRequest('name, phone, email, password si qrToken sunt obligatorii');
    }

    // Resolve QR token -> barberId
    const qrResult = await db.send(new GetCommand({
      TableName: TABLE,
      Key: { PK: `QR#${qrToken}`, SK: 'METADATA' },
    }));

    if (!qrResult.Item) return notFound('QR code invalid sau expirat');

    const barberId = qrResult.Item.barberId as string;
    const clientId = uuid();

    // Inregistrare in Cognito
    const signUpResult = await cognito.send(new SignUpCommand({
      ClientId: process.env.CLIENT_USER_POOL_CLIENT_ID!,
      Username: email,
      Password: password,
      UserAttributes: [
        { Name: 'name', Value: name },
        { Name: 'phone_number', Value: phone },
        { Name: 'email', Value: email },
        { Name: 'custom:clientId', Value: clientId },
        { Name: 'custom:barberId', Value: barberId },
      ],
    }));

    const cognitoSub = signUpResult.UserSub!;

    // Salvare in DynamoDB
    await db.send(new PutCommand({
      TableName: TABLE,
      Item: {
        PK: `CLIENT#${clientId}`,
        SK: 'PROFILE',
        clientId,
        name,
        phone,
        email,
        barberId,
        cognitoSub,
        createdAt: new Date().toISOString(),
      },
    }));

    return ok({ clientId, barberId, message: 'Cont creat. Verifica emailul pentru confirmare.' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Eroare interna';
    return serverError(message);
  }
};
