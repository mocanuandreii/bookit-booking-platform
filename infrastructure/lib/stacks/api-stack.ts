import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import * as path from 'path';

interface ApiStackProps extends cdk.StackProps {
  table: dynamodb.Table;
  barberUserPool: cognito.UserPool;
  clientUserPool: cognito.UserPool;
  barberUserPoolClient: cognito.UserPoolClient;
  clientUserPoolClient: cognito.UserPoolClient;
}

export class ApiStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    const { table, barberUserPool, clientUserPool, barberUserPoolClient, clientUserPoolClient } = props;

    const backendPath = path.join(__dirname, '../../../backend');

    // Pass -c frontendUrl=https://your-domain.com at deploy time to lock CORS
    // down to the real frontend origin and point generated QR links there.
    // Falls back to all origins / a placeholder domain for local dev.
    const frontendUrl = this.node.tryGetContext('frontendUrl') as string | undefined;

    const commonEnv = {
      TABLE_NAME: table.tableName,
      BARBER_USER_POOL_ID: barberUserPool.userPoolId,
      CLIENT_USER_POOL_ID: clientUserPool.userPoolId,
      BARBER_USER_POOL_CLIENT_ID: barberUserPoolClient.userPoolClientId,
      CLIENT_USER_POOL_CLIENT_ID: clientUserPoolClient.userPoolClientId,
      APP_BASE_URL: frontendUrl ?? 'https://rezervari.app',
      REGION: this.region,
    };

    const lambdaRole = new iam.Role(this, 'LambdaRole', {
      assumedBy: new iam.ServicePrincipal('lambda.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole'),
      ],
    });

    table.grantReadWriteData(lambdaRole);

    // SNS Publish to a phone number (not a topic) has no ARN to scope to -
    // '*' is the AWS-documented resource for direct-to-phone sns:Publish.
    lambdaRole.addToPolicy(new iam.PolicyStatement({
      actions: ['sns:Publish'],
      resources: ['*'],
    }));

    const makeFn = (id: string, handler: string) =>
      new lambda.Function(this, id, {
        runtime: lambda.Runtime.NODEJS_22_X,
        handler,
        code: lambda.Code.fromAsset(backendPath),
        environment: commonEnv,
        role: lambdaRole,
        timeout: cdk.Duration.seconds(30),
      });

    // Lambda functions
    const barberRegisterFn     = makeFn('BarberRegisterFn',     'dist/functions/barbers/register.handler');
    const barberScheduleFn     = makeFn('BarberScheduleFn',     'dist/functions/barbers/schedule.handler');
    const barberQrFn           = makeFn('BarberQrFn',           'dist/functions/barbers/qr.handler');
    const barberSlotsFn        = makeFn('BarberSlotsFn',        'dist/functions/barbers/slots.handler');
    const barberReservationsFn = makeFn('BarberReservationsFn', 'dist/functions/barbers/reservations.handler');
    const clientRegisterFn     = makeFn('ClientRegisterFn',     'dist/functions/clients/register.handler');
    const clientReservationsFn = makeFn('ClientReservationsFn', 'dist/functions/clients/reservations.handler');
    const reservationCreateFn  = makeFn('ReservationCreateFn',  'dist/functions/reservations/create.handler');
    const reservationCancelFn  = makeFn('ReservationCancelFn',  'dist/functions/reservations/cancel.handler');
    const qrResolveFn          = makeFn('QrResolveFn',          'dist/functions/qr/resolve.handler');

    // API Gateway
    const api = new apigateway.RestApi(this, 'RezervariApi', {
      restApiName: 'rezervari-api',
      defaultCorsPreflightOptions: {
        allowOrigins: frontendUrl ? [frontendUrl] : apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['Content-Type', 'Authorization'],
      },
    });

    // Cognito authorizers
    const barberAuthorizer = new apigateway.CognitoUserPoolsAuthorizer(this, 'BarberAuthorizer', {
      cognitoUserPools: [barberUserPool],
    });

    const clientAuthorizer = new apigateway.CognitoUserPoolsAuthorizer(this, 'ClientAuthorizer', {
      cognitoUserPools: [clientUserPool],
    });

    const authOpts = (authorizer: apigateway.CognitoUserPoolsAuthorizer) => ({
      authorizer,
      authorizationType: apigateway.AuthorizationType.COGNITO,
    });

    // Routes
    // POST /barbers/register (public)
    const barbers = api.root.addResource('barbers');
    barbers.addResource('register').addMethod('POST', new apigateway.LambdaIntegration(barberRegisterFn));

    // PUT /barbers/{id}/schedule (barber auth)
    const barberId = barbers.addResource('{barberId}');
    barberId.addResource('schedule').addMethod('PUT', new apigateway.LambdaIntegration(barberScheduleFn), authOpts(barberAuthorizer));

    // GET /barbers/{id}/qr (barber auth)
    barberId.addResource('qr').addMethod('GET', new apigateway.LambdaIntegration(barberQrFn), authOpts(barberAuthorizer));

    // GET /barbers/{id}/slots (client auth)
    barberId.addResource('slots').addMethod('GET', new apigateway.LambdaIntegration(barberSlotsFn), authOpts(clientAuthorizer));

    // GET /barbers/{id}/reservations (barber auth)
    barberId.addResource('reservations').addMethod('GET', new apigateway.LambdaIntegration(barberReservationsFn), authOpts(barberAuthorizer));

    // POST /clients/register (public)
    const clients = api.root.addResource('clients');
    clients.addResource('register').addMethod('POST', new apigateway.LambdaIntegration(clientRegisterFn));

    // GET /clients/{id}/reservations (client auth)
    clients.addResource('{clientId}').addResource('reservations')
      .addMethod('GET', new apigateway.LambdaIntegration(clientReservationsFn), authOpts(clientAuthorizer));

    // POST /reservations (client auth)
    // DELETE /reservations/{id} (client auth)
    const reservations = api.root.addResource('reservations');
    reservations.addMethod('POST', new apigateway.LambdaIntegration(reservationCreateFn), authOpts(clientAuthorizer));
    reservations.addResource('{reservationId}').addMethod('DELETE', new apigateway.LambdaIntegration(reservationCancelFn), authOpts(clientAuthorizer));

    // GET /join/{qrToken} (public)
    api.root.addResource('join').addResource('{qrToken}').addMethod('GET', new apigateway.LambdaIntegration(qrResolveFn));

    new cdk.CfnOutput(this, 'ApiUrl', { value: api.url });
  }
}
