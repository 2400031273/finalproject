# PS042 - Digital Capital Campaign & Micro-Contribution Management Engine

## Review Rubrics
1. Problem Analysis and Requirement Specification
2. Microservice Identification and Service Discovery
3. JWT Authentication
4. API Gateway Configuration

## Services
- Eureka Server: 8761
- API Gateway: 8090
- Campaign Service: 8001
- Contribution Service: 8002
- Payment Service: 8003
- Auth Service: 8004

## Clean Eclipse Import
1. Close/delete the previously imported PS042 projects from the workspace (choose **Do not delete contents**).
2. Extract this ZIP to a new folder.
3. In STS: File -> Import -> Maven -> Existing Maven Projects.
4. Select the extracted `ps042_project` folder.
5. Select the six service projects (the root aggregator may also appear).
6. Finish and wait for Maven dependencies to download.
7. Right-click each project -> Maven -> Update Project -> Force Update.

## Run Order
1. eureka-server
2. auth-service
3. campaign-service
4. contribution-service
5. payment-service
6. api-gateway

## Required environment variables
Set `DB_PASSWORD` to the PostgreSQL password used by the services and `JWT_SECRET`
to a secret of at least 32 bytes. Use the same `JWT_SECRET` for auth-service,
campaign-service, and api-gateway so all services can validate issued tokens.

## Demo
Use the Postman collection in `postman_collection.json`.
Login through `/auth/login`, copy the JWT, then use it as a Bearer token for protected APIs.

## Port-conflict correction

The API Gateway is configured for port `8090` because port `8080` was returning a Jenkins/Stapler response on the development machine. The frontend Vite proxy and Postman collection use port `8090` as well. If port `8090` is already occupied on your computer, choose another free port and update both the gateway `server.port` and the frontend `vite.config.js` target to match.
