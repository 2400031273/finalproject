# Review Checklist – PS042

## Rubric 1: Problem Analysis and Requirement Specification
- [x] Problem statement
- [x] Functional requirements
- [x] Non-functional requirements
- [x] Actors and request flow

## Rubric 2: Microservice Identification and Service Discovery
- [x] Campaign Service
- [x] Contribution Service
- [x] Payment Service
- [x] Auth Service
- [x] Eureka Server
- [x] `lb://SERVICE-NAME` discovery routing

## Rubric 3: JWT Authentication
- [x] Login endpoint
- [x] JWT generation
- [x] JWT expiration
- [x] Gateway token validation
- [x] 401 for missing/invalid token
- [x] CREATOR authorization for campaign creation

## Rubric 4: API Gateway Configuration
- [x] Single external entry point: port 8090
- [x] Auth route
- [x] Campaign route
- [x] Contribution route
- [x] Payment route
- [x] Eureka-based load balancing

## Demo order

1. Start Eureka.
2. Start Auth, Campaign, Contribution and Payment services.
3. Start API Gateway.
4. Open `http://localhost:8761` and show registrations.
5. Register/login and copy JWT.
6. Call `/campaigns` without JWT → 401.
7. Call `/campaigns` with JWT → success.
8. Create a campaign as CREATOR.
9. Contribute as BACKER.
10. Show the contribution response containing payment result and updated campaign amount.
