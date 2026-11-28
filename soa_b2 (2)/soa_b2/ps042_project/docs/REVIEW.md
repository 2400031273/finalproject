# PS042 Review Notes

## 1. Problem Analysis and Requirement Specification

### Problem
VentureSeed Capital Networks needs a scalable crowdfunding platform for individuals, startups and non-profits to host campaigns, accept financial contributions, process payments safely and track funding progress.

### Functional requirements
- User registration and login
- JWT authentication
- Campaign creation and management
- Campaign listing and tracking
- Contribution creation and tracking
- Payment processing
- Inter-service communication
- Service discovery
- Centralized API gateway
- Load-balanced routing

### Non-functional requirements
- Security: JWT-based authentication
- Scalability: independent microservices and load balancing
- Availability: services can be scaled independently
- Maintainability: separate business capabilities
- Performance: gateway-based routing and service discovery

## 2. Microservice Identification and Service Discovery

| Service | Responsibility | Port |
|---|---|---:|
| Eureka Server | Service registry/discovery | 8761 |
| API Gateway | Central entry point, JWT validation, routing | 8090 |
| Auth Service | Registration, login, JWT generation | 8004 |
| Campaign Service | Campaign lifecycle and funding | 8001 |
| Contribution Service | Contribution workflow | 8002 |
| Payment Service | Mock payment processing | 8003 |

All application services register with Eureka. The gateway routes using `lb://SERVICE-NAME`.

## 3. JWT Authentication

1. User registers.
2. User logs in with username/password.
3. Auth service generates a signed JWT containing username and role.
4. Client sends `Authorization: Bearer <token>`.
5. API Gateway validates the signature and expiration.
6. Missing/invalid tokens receive HTTP 401 for protected routes.
7. The campaign service also checks the creator role for campaign creation.

## 4. API Gateway

Routes:

- `/auth/**` → `AUTH-SERVICE`
- `/campaigns/**` → `CAMPAIGN-SERVICE`
- `/contributions/**` → `CONTRIBUTION-SERVICE`
- `/payments/**` → `PAYMENT-SERVICE`

The routes use Eureka service names and load-balanced URIs. The gateway is the single external entry point.

## 5. Inter-service communication

For a contribution:

Contribution Service → Campaign Service (validate campaign) → Payment Service (process payment) → Campaign Service (update funded amount).

This demonstrates the required contribution → campaign → payment communication path.
