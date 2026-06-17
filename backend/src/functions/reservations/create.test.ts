import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { APIGatewayProxyEvent } from 'aws-lambda';

const sendMock = vi.fn();

vi.mock('../../shared/dynamodb', () => ({
  db: { send: (...args: unknown[]) => sendMock(...args) },
  TABLE: 'rezervari-test',
}));

vi.mock('../../shared/sns', () => ({
  sendSms: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('uuid', () => ({ v4: () => 'generated-reservation-id' }));

import { handler } from './create';

function makeEvent(body: unknown, cognitoSub = 'cognito-sub-client-1'): APIGatewayProxyEvent {
  return {
    body: JSON.stringify(body),
    requestContext: { authorizer: { claims: { sub: cognitoSub } } },
  } as unknown as APIGatewayProxyEvent;
}

describe('reservations/create handler', () => {
  beforeEach(() => {
    sendMock.mockReset();
  });

  it('returns 400 when required fields are missing', async () => {
    const res = await handler(makeEvent({ date: '2026-07-01', time: '10:00' }), {} as never, () => {});
    expect(res!.statusCode).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('returns 400 when the slot is already booked', async () => {
    sendMock.mockResolvedValueOnce({ Item: { status: 'BOOKED' } }); // GetCommand slot check

    const res = await handler(
      makeEvent({ barberId: 'barber-1', date: '2026-07-01', time: '10:00' }),
      {} as never,
      () => {}
    );

    expect(res!.statusCode).toBe(400);
    expect(JSON.parse(res!.body).error).toMatch(/deja rezervat/i);
  });

  it('creates the reservation and marks the slot booked when available', async () => {
    sendMock
      .mockResolvedValueOnce({ Item: undefined }) // GetCommand slot check -> AVAILABLE
      .mockResolvedValueOnce({ Items: [{ clientId: 'client-1', name: 'Maria', phone: '+40700000000' }] }) // QueryCommand client lookup
      .mockResolvedValueOnce({}) // PutCommand slot
      .mockResolvedValueOnce({}) // PutCommand reservation
      .mockResolvedValueOnce({ Item: { name: 'Ion', phone: '+40711111111' } }); // GetCommand barber profile

    const res = await handler(
      makeEvent({ barberId: 'barber-1', date: '2026-07-01', time: '10:00' }),
      {} as never,
      () => {}
    );

    expect(res!.statusCode).toBe(200);
    const body = JSON.parse(res!.body);
    expect(body.data).toMatchObject({
      reservationId: 'generated-reservation-id',
      barberId: 'barber-1',
      clientId: 'client-1',
      status: 'CONFIRMED',
    });
  });
});
