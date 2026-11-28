@echo off
echo Starting PS042 microservices...
start "EUREKA-SERVER" cmd /k "cd eureka-server && mvn spring-boot:run"
timeout /t 8 /nobreak >nul
start "AUTH-SERVICE" cmd /k "cd auth-service && mvn spring-boot:run"
start "CAMPAIGN-SERVICE" cmd /k "cd campaign-service && mvn spring-boot:run"
start "PAYMENT-SERVICE" cmd /k "cd payment-service && mvn spring-boot:run"
start "CONTRIBUTION-SERVICE" cmd /k "cd contribution-service && mvn spring-boot:run"
timeout /t 8 /nobreak >nul
start "API-GATEWAY" cmd /k "cd api-gateway && mvn spring-boot:run"
echo Services are starting. Open http://localhost:8761 after a few seconds.
