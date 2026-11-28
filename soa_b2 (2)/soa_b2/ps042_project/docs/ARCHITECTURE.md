# Architecture

```text
                              CLIENT
                                |
                                v
                         +--------------+
                         | API GATEWAY  |
                         |    :8090     |
                         +--------------+
                                |
                         JWT validation
                                |
                                v
                         +--------------+
                         | EUREKA SERVER|
                         |    :8761     |
                         +--------------+
                           /    |    \\
                          v     v     v
                    AUTH :8004 CAMPAIGN :8001
                              |          \\
                              |           \\
                         CONTRIBUTION     PAYMENT
                            :8002            :8003

Contribution path:
CLIENT -> GATEWAY -> CONTRIBUTION -> CAMPAIGN(validate) -> PAYMENT -> CAMPAIGN(fund)
```

## Why this decomposition?

- Authentication is isolated from campaign business logic.
- Campaign management has its own lifecycle and data model.
- Contributions represent financial intent and workflow.
- Payment is isolated so a real provider can replace the mock implementation later.
- Eureka decouples callers from physical service addresses.
- Gateway provides a single external endpoint and load-balanced `lb://` routing.
