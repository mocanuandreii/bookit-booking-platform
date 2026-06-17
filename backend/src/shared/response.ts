export const ok = (data: unknown) => ({
  statusCode: 200,
  headers: cors(),
  body: JSON.stringify({ success: true, data }),
});

export const created = (data: unknown) => ({
  statusCode: 201,
  headers: cors(),
  body: JSON.stringify({ success: true, data }),
});

export const badRequest = (error: string) => ({
  statusCode: 400,
  headers: cors(),
  body: JSON.stringify({ success: false, error }),
});

export const forbidden = (error: string) => ({
  statusCode: 403,
  headers: cors(),
  body: JSON.stringify({ success: false, error }),
});

export const notFound = (error: string) => ({
  statusCode: 404,
  headers: cors(),
  body: JSON.stringify({ success: false, error }),
});

export const serverError = (error: string) => ({
  statusCode: 500,
  headers: cors(),
  body: JSON.stringify({ success: false, error }),
});

const cors = () => ({
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
});
