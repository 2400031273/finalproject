# CapitalBridge Frontend

Frontend for **Digital Capital Campaign & Micro-Contribution Management Engine**.

## Backend expected

The provided Spring Boot backend uses:

- Eureka Server: `http://localhost:8761`
- API Gateway: `http://localhost:8090`
- Auth Service: `8004`
- Campaign Service: `8001`
- Contribution Service: `8002`
- Payment Service: `8003`

The frontend uses a Vite development proxy, so browser requests are made to `/api/...` and Vite forwards them to `http://localhost:8090`. This avoids needing a separate CORS configuration during local review.

## Run

1. Install Node.js (18+ recommended).
2. Open this folder in a terminal.
3. Run:

```bash
npm install
npm run dev
```

4. Open:

`http://localhost:5173`

## Demo accounts

Creator:
- username: `creator`
- password: `creator123`

Backer:
- username: `backer`
- password: `backer123`

## Review flow

1. Start Eureka.
2. Start Auth, Campaign, Contribution, Payment and API Gateway.
3. Start the frontend.
4. Sign in as `creator`.
5. Create a campaign.
6. Sign out.
7. Sign in as `backer`.
8. Open the campaign and contribute.
9. The frontend calls the Contribution Service through the API Gateway. The backend validates the campaign, calls Payment Service, then updates the campaign funding.

## Important backend note

Your current backend stores users and campaigns in memory, so data resets when the corresponding service restarts. The Payment Service is a simulated payment workflow for the review project.

## Updated gateway port

The API Gateway now runs on `http://localhost:8090` to avoid the Jenkins service that was answering on port `8080` on the development machine. `vite.config.js` proxies `/api/*` requests to port `8090`.

After extracting this ZIP, run `npm install` (do not reuse a `node_modules` folder copied from another operating system), then `npm run dev`.
