import { APIGatewayProxyEvent } from 'aws-lambda';

export function getClaims(event: APIGatewayProxyEvent): Record<string, string> | undefined {
  return event.requestContext.authorizer?.claims as Record<string, string> | undefined;
}

export function callerBarberId(event: APIGatewayProxyEvent): string | undefined {
  return getClaims(event)?.['custom:barberId'];
}

export function callerClientId(event: APIGatewayProxyEvent): string | undefined {
  return getClaims(event)?.['custom:clientId'];
}
