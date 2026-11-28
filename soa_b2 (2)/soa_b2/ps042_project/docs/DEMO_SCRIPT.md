# 3–5 Minute Review Demo Script

### 1. Problem Analysis
"The problem is to build a scalable crowdfunding platform where campaign creators can raise funds and backers can contribute securely. The major requirements are campaign management, contribution processing, payment handling, JWT security, service discovery and gateway-based routing."

### 2. Eureka
Open `http://localhost:8761` and say:
"Each business service registers with Eureka. This avoids hardcoding service locations and allows the gateway to discover service instances."

### 3. JWT
Use `/auth/login` and show the returned token.
Then call `/campaigns` without the token and show `401 Unauthorized`.
Add `Authorization: Bearer <token>` and repeat the request.

Say:
"JWT makes the request stateless. The gateway verifies the signature and expiration before forwarding protected requests."

### 4. Gateway
Use only `http://localhost:8090` from the client.
Show `/campaigns`, `/contributions` and `/payments` routes.

Say:
"The client does not need to know the actual service ports. The gateway uses Eureka service names and load-balanced `lb://` routes."

### 5. Inter-service communication
Create a campaign, then contribute.

Say:
"The contribution service first calls Campaign Service to validate the campaign, then calls Payment Service for payment, and after success calls Campaign Service again to update the funded amount."
