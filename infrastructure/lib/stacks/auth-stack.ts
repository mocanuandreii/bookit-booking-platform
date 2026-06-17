import * as cdk from 'aws-cdk-lib';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import { Construct } from 'constructs';

export class AuthStack extends cdk.Stack {
  public readonly barberUserPool: cognito.UserPool;
  public readonly clientUserPool: cognito.UserPool;
  public readonly barberUserPoolClient: cognito.UserPoolClient;
  public readonly clientUserPoolClient: cognito.UserPoolClient;

  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // User pool pentru frizeri
    this.barberUserPool = new cognito.UserPool(this, 'BarberUserPool', {
      userPoolName: 'rezervari-barbers',
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      autoVerify: { email: true },
      standardAttributes: {
        email: { required: true, mutable: true },
        phoneNumber: { required: true, mutable: true },
        fullname: { required: true, mutable: true },
      },
      passwordPolicy: {
        minLength: 8,
        requireDigits: true,
        requireUppercase: false,
        requireSymbols: false,
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    this.barberUserPoolClient = this.barberUserPool.addClient('BarberWebClient', {
      authFlows: {
        userPassword: true,
        userSrp: true,
      },
      generateSecret: false,
    });

    // User pool pentru clienti
    this.clientUserPool = new cognito.UserPool(this, 'ClientUserPool', {
      userPoolName: 'rezervari-clients',
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      autoVerify: { email: true },
      standardAttributes: {
        email: { required: true, mutable: true },
        phoneNumber: { required: true, mutable: true },
        fullname: { required: true, mutable: true },
      },
      passwordPolicy: {
        minLength: 8,
        requireDigits: true,
        requireUppercase: false,
        requireSymbols: false,
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });

    this.clientUserPoolClient = this.clientUserPool.addClient('ClientWebClient', {
      authFlows: {
        userPassword: true,
        userSrp: true,
      },
      generateSecret: false,
    });

    new cdk.CfnOutput(this, 'BarberUserPoolId', { value: this.barberUserPool.userPoolId });
    new cdk.CfnOutput(this, 'BarberUserPoolClientId', { value: this.barberUserPoolClient.userPoolClientId });
    new cdk.CfnOutput(this, 'ClientUserPoolId', { value: this.clientUserPool.userPoolId });
    new cdk.CfnOutput(this, 'ClientUserPoolClientId', { value: this.clientUserPoolClient.userPoolClientId });
  }
}
