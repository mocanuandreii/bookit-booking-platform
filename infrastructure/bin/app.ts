#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { DatabaseStack } from '../lib/stacks/database-stack';
import { AuthStack } from '../lib/stacks/auth-stack';
import { ApiStack } from '../lib/stacks/api-stack';

const app = new cdk.App();

const env = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: process.env.CDK_DEFAULT_REGION ?? 'eu-central-1',
};

const dbStack = new DatabaseStack(app, 'RezervariDatabaseStack', { env });

const authStack = new AuthStack(app, 'RezervariAuthStack', { env });

new ApiStack(app, 'RezervariApiStack', {
  env,
  table: dbStack.table,
  barberUserPool: authStack.barberUserPool,
  clientUserPool: authStack.clientUserPool,
  barberUserPoolClient: authStack.barberUserPoolClient,
  clientUserPoolClient: authStack.clientUserPoolClient,
});
