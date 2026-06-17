import { APIGatewayProxyHandler } from 'aws-lambda';
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { CognitoIdentityProviderClient, SignUpCommand } from '@aws-sdk/client-cognito-identity-provider';
import { v4 as uuid } from 'uuid';
import { db, TABLE } from '../../shared/dynamodb';
import { ok, badRequest, serverError } from '../../shared/response';

const cognito = new CognitoIdentityProviderClient({ region: process.env.REGION });

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    const body = JSON.parse(event.body ?? '{}');
    const { name, phone, email, password } = body;

    if (!name || !phone || !email || !password) {
      return badRequest('name, phone, email si password sunt obligatorii');
    }

    const barberId = uuid();

    // Inregistrare in Cognito
    const signUpResult = await cognito.send(new SignUpCommand({
      ClientId: process.env.BARBER_USER_POOL_CLIENT_ID!,
      Username: email,
      Password: password,
      UserAttributes: [
        { Name: 'name', Value: name },
        { Name: 'phone_number', Value: phone },
        { Name: 'email', Value: email },
        { Name: 'custom:barberId', Value: barberId },
      ],
    }));

    const cognitoSub = signUpResult.UserSub!;

    // Salvare in DynamoDB
    await db.send(new PutCommand({
      TableName: TABLE,
      Item: {
        PK: `BARBER#${barberId}`,
        SK: 'PROFILE',
        barberId,
        name,
        phone,
        email,
        cognitoSub,
        createdAt: new Date().toISOString(),
      },
    }));

    return ok({ barberId, message: 'Cont creat. Verifica emailul pentru confirmare.' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Eroare interna';
    return serverError(message);
  }
};
