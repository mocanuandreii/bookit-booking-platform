# BookIt — Rezervari pentru frizeri

Aplicatie de programari online: frizerul isi configureaza orarul si trimite clientilor un cod QR unic;
clientul scaneaza codul, isi creeaza cont si rezerva un slot liber. Ambele parti primesc SMS de confirmare.

## Arhitectura

Doua Cognito user pools separate (frizeri / clienti), un API Gateway cu autorizatori Cognito per-rol,
Lambda-uri Node.js per endpoint, si un singur tabel DynamoDB (single-table design).

```mermaid
flowchart LR
    subgraph Frontend
        A[Angular SPA]
    end

    subgraph AWS
        APIGW[API Gateway<br/>+ Cognito Authorizers]
        L[Lambda Functions]
        DDB[(DynamoDB<br/>single-table)]
        CB[Cognito<br/>Barber User Pool]
        CC[Cognito<br/>Client User Pool]
        SNS[SNS<br/>SMS]
    end

    A -- "Auth: SRP login" --> CB
    A -- "Auth: SRP login" --> CC
    A -- "REST calls + ID token" --> APIGW
    APIGW --> L
    L --> DDB
    L -- "SignUp" --> CB
    L -- "SignUp" --> CC
    L -- "Publish SMS" --> SNS
```

### De ce doua user pools

Un frizer si un client sunt entitati complet diferite (roluri diferite, atribute diferite), asa ca
fiecare are propriul Cognito user pool si propriul authorizer la nivel de API Gateway. Frontend-ul
foloseste `amazon-cognito-identity-js` direct (in loc de Amplify) ca sa poata autentifica impotriva
oricaruia din cele doua pool-uri, in functie de rolul ales pe ecranul de login.

### Model de date (DynamoDB single-table `rezervari`)

```
BARBER#<id>  PROFILE          -> profil frizer
BARBER#<id>  SCHEDULE         -> orar de lucru
BARBER#<id>  QR               -> token QR + url
BARBER#<id>  SLOT#<date>#<time> -> status slot (AVAILABLE/BOOKED)
CLIENT#<id>  PROFILE          -> profil client (cu barberId asociat)
CLIENT#<id>  RESERVATION#<id> -> rezervare
QR#<token>   METADATA         -> lookup token -> barberId
```

GSI `cognitoSub-index` permite cautarea unui client/frizer dupa `cognitoSub`-ul Cognito.

### Autorizare

Fiecare Lambda care primeste un `barberId`/`clientId` in path verifica explicit ca acel id corespunde
cu `custom:barberId`/`custom:clientId` din claims-urile JWT ale apelantului (vezi `backend/src/shared/auth.ts`),
inainte de a citi/scrie date. Cererile pentru alt frizer/client decat cel autentificat primesc `403`.

### Endpoint-uri API

```
POST   /barbers/register                  [public]
PUT    /barbers/{barberId}/schedule        [barber auth]
GET    /barbers/{barberId}/qr              [barber auth]
GET    /barbers/{barberId}/slots           [client auth]  ?date=YYYY-MM-DD
GET    /barbers/{barberId}/reservations    [barber auth]  ?date=YYYY-MM-DD
POST   /clients/register                   [public]
GET    /clients/{clientId}/reservations    [client auth]
POST   /reservations                       [client auth]
DELETE /reservations/{reservationId}       [client auth]
GET    /join/{qrToken}                     [public]
```

## Deploy (AWS CDK)

Necesita credentiale AWS configurate (`aws configure`) si CDK bootstrap o singura data per cont/regiune.

```bash
cd infrastructure
npm install
cdk bootstrap

# Deploy fara restrictie de CORS (potrivit pentru dezvoltare):
cdk deploy --all

# Deploy cu CORS si link-uri QR restrictionate la domeniul real al frontend-ului:
cdk deploy --all -c frontendUrl=https://app.exemplul-tau.ro
```

Output-urile stack-urilor (`ApiUrl`, `BarberUserPoolId`, `BarberUserPoolClientId`,
`ClientUserPoolId`, `ClientUserPoolClientId`) trebuie copiate in
`frontend/src/environments/environment.ts` (si `environment.prod.ts`):

```ts
export const environment = {
  production: false,
  apiUrl: 'https://xxxxxxxxxx.execute-api.eu-central-1.amazonaws.com/prod',
  barberCognito: { userPoolId: '...', userPoolClientId: '...' },
  clientCognito: { userPoolId: '...', userPoolClientId: '...' },
};
```

Backend-ul trebuie compilat inainte de deploy (CDK incarca codul din `backend/dist`):

```bash
cd backend
npm install
npm run build
```

## Rulare locala (frontend)

```bash
cd frontend
npm install
npm start        # ng serve, http://localhost:4200
npm test         # ng test (vitest)
npm run build    # build de productie
```

Frontend-ul are nevoie de un backend deja deployat (sau de inca un mediu CDK separat) pentru ca
autentificarea (Cognito) si toate request-urile API sunt reale, nu mock-uite.

## Teste

```bash
cd backend && npm test     # vitest — logica Lambda-urilor
cd frontend && npm test    # vitest prin Angular CLI — servicii/componente
```
