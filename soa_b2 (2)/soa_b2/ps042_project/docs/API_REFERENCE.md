# API Reference

Base URL: `http://localhost:8090`

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| POST | `/auth/register` | No | Register BACKER/CREATOR |
| POST | `/auth/login` | No | Generate JWT |
| POST | `/campaigns` | JWT + CREATOR | Create campaign |
| GET | `/campaigns` | JWT | List campaigns |
| GET | `/campaigns/{id}` | JWT | Get campaign |
| POST | `/campaigns/{id}/fund?amount=5000` | JWT | Update raised amount |
| GET | `/campaigns/{id}/validate` | JWT | Validate campaign for contribution |
| POST | `/contributions` | JWT | Create contribution |
| GET | `/contributions` | JWT | List contributions |
| GET | `/contributions/{id}` | JWT | Get contribution |
| POST | `/payments` | JWT | Mock payment endpoint |

The payment endpoint is primarily called internally by Contribution Service.
