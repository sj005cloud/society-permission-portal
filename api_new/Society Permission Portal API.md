---
title: Society Permission Portal API
language_tabs:
  - shell: Shell
  - http: HTTP
  - javascript: JavaScript
  - ruby: Ruby
  - python: Python
  - php: PHP
  - java: Java
  - go: Go
toc_footers: []
includes: []
search: true
code_clipboard: true
highlight_theme: darkula
headingLevel: 2
generator: '@tarslib/widdershins v4.0.30'
---

# Society Permission Portal API

API for managing society events, permissions, and approvals within Thapar.

This portal enables societies to:

- Create and manage events
- Request permissions for various activities (desk bookings, late hours, general permissions)
- Track approval workflows through multiple authority levels
- Raise and manage objections

The system supports role-based access control with roles including Admin, DOSA, PA, Society Faculty Advisors, Society Executive Board members.

**Authentication**: JWT tokens contain userId, email, role, and societyId (for society members). The backend derives createdBy and societyId fields from the JWT.

Base URLs:

# Authentication

- HTTP Authentication, scheme: bearer

# Default

## POST Exchange email/password for JWT

POST /auth/login

> Body Parameters

```json
{
  "email": "user@example.com",
  "password": "string"
}
```

### Params

| Name | Location | Type                        | Required | Description |
| ---- | -------- | --------------------------- | -------- | ----------- |
| body | body     | [LoginReq](#schemaloginreq) | no       | none        |

> Response Examples

> 200 Response

```json
{
  "token": "string",
  "userId": "2c4a230c-5085-4924-a3e1-25fb4fc5965b",
  "email": "string",
  "role": "ADMIN",
  "societyId": "c64fbaf3-935b-41f4-a85c-015928164d8a"
}
```

### Responses

| HTTP Status Code | Meaning                                                         | Description                                 | Data schema                   |
| ---------------- | --------------------------------------------------------------- | ------------------------------------------- | ----------------------------- |
| 200              | [OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)         | JWT issued                                  | [LoginResp](#schemaloginresp) |
| 401              | [Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1) | Unauthorized - Invalid or missing JWT token | [Error](#schemaerror)         |

## GET List events (paginated)

GET /events

Accessible to:

- SOCIETY_EB and SOCIETY_FACULTY: only events of their own society
- DOSA and ADMIN: all events, with optional societyId filter

### Params

| Name      | Location | Type                    | Required | Description                                       |
| --------- | -------- | ----------------------- | -------- | ------------------------------------------------- |
| page      | query    | integer                 | no       | none                                              |
| limit     | query    | integer                 | no       | none                                              |
| status    | query    | [Status](#schemastatus) | no       | none                                              |
| societyId | query    | string(uuid)            | no       | Filter by society (only effective for DOSA/ADMIN) |

#### Enum

| Name   | Value             |
| ------ | ----------------- |
| status | DRAFT             |
| status | SUBMITTED         |
| status | FACULTY_APPROVED  |
| status | BUDGET_APPROVED   |
| status | CONFIRMED         |
| status | REJECTED          |
| status | REVISION_REQUIRED |

> Response Examples

> 200 Response

```json
{
  "data": [
    {
      "name": "RoboWars 2026",
      "tags": ["technical", "robotics", "workshop", "featured"],
      "targetYears": [1, 2, 3, 4],
      "venue": "Main Auditorium",
      "dateFrom": "2026-03-15",
      "dateTo": "2026-03-16",
      "timeFrom": "09:00",
      "timeTo": "18:00",
      "tentativeBudget": 50000,
      "purpose": "Annual inter-college robotics competition with workshops and guest lectures",
      "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
      "societyId": "c64fbaf3-935b-41f4-a85c-015928164d8a",
      "status": "DRAFT",
      "createdByUserId": "4d2aef9a-17b0-44e6-902e-616812033620",
      "createdAt": "2019-08-24T14:15:22Z",
      "updatedAt": "2019-08-24T14:15:22Z"
    }
  ],
  "meta": {
    "page": 0,
    "limit": 0,
    "total": 0
  }
}
```

### Responses

| HTTP Status Code | Meaning                                                 | Description          | Data schema                             |
| ---------------- | ------------------------------------------------------- | -------------------- | --------------------------------------- |
| 200              | [OK](https://tools.ietf.org/html/rfc7231#section-6.3.1) | Paginated event list | [PagedEventResp](#schemapagedeventresp) |

## POST Create event

POST /events

Creates an event for the authenticated user's society. societyId and createdByUserId are derived from JWT.

> Body Parameters

```json
{
  "name": "RoboWars 2026",
  "tags": ["technical", "robotics", "workshop", "featured"],
  "targetYears": [1, 2, 3, 4],
  "venue": "Main Auditorium",
  "dateFrom": "2026-03-15",
  "dateTo": "2026-03-16",
  "timeFrom": "09:00",
  "timeTo": "18:00",
  "tentativeBudget": 50000,
  "purpose": "Annual inter-college robotics competition with workshops and guest lectures"
}
```

### Params

| Name | Location | Type                        | Required | Description |
| ---- | -------- | --------------------------- | -------- | ----------- |
| body | body     | [EventReq](#schemaeventreq) | yes      | none        |

> Response Examples

> 201 Response

```json
{
  "name": "RoboWars 2026",
  "tags": ["technical", "robotics", "workshop", "featured"],
  "targetYears": [1, 2, 3, 4],
  "venue": "Main Auditorium",
  "dateFrom": "2026-03-15",
  "dateTo": "2026-03-16",
  "timeFrom": "09:00",
  "timeTo": "18:00",
  "tentativeBudget": 50000,
  "purpose": "Annual inter-college robotics competition with workshops and guest lectures",
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "societyId": "c64fbaf3-935b-41f4-a85c-015928164d8a",
  "status": "DRAFT",
  "createdByUserId": "4d2aef9a-17b0-44e6-902e-616812033620",
  "createdAt": "2019-08-24T14:15:22Z",
  "updatedAt": "2019-08-24T14:15:22Z"
}
```

### Responses

| HTTP Status Code | Meaning                                                          | Description                       | Data schema                   |
| ---------------- | ---------------------------------------------------------------- | --------------------------------- | ----------------------------- |
| 201              | [Created](https://tools.ietf.org/html/rfc7231#section-6.3.2)     | Event created                     | [EventResp](#schemaeventresp) |
| 400              | [Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1) | Bad Request                       | [Error](#schemaerror)         |
| 403              | [Forbidden](https://tools.ietf.org/html/rfc7231#section-6.5.3)   | User does not belong to a society | [Error](#schemaerror)         |

## GET Get event details with permissions

GET /events/{id}

Accessible to any authenticated user who can view the event:

- SOCIETY_EB / SOCIETY_FACULTY: only if the event belongs to their society
- DOSA / ADMIN: any event

### Params

| Name | Location | Type         | Required | Description |
| ---- | -------- | ------------ | -------- | ----------- |
| id   | path     | string(uuid) | yes      | none        |

> Response Examples

> 200 Response

```json
{
  "name": "RoboWars 2026",
  "tags": ["technical", "robotics", "workshop", "featured"],
  "targetYears": [1, 2, 3, 4],
  "venue": "Main Auditorium",
  "dateFrom": "2026-03-15",
  "dateTo": "2026-03-16",
  "timeFrom": "09:00",
  "timeTo": "18:00",
  "tentativeBudget": 50000,
  "purpose": "Annual inter-college robotics competition with workshops and guest lectures",
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "societyId": "c64fbaf3-935b-41f4-a85c-015928164d8a",
  "status": "DRAFT",
  "createdByUserId": "4d2aef9a-17b0-44e6-902e-616812033620",
  "createdAt": "2019-08-24T14:15:22Z",
  "updatedAt": "2019-08-24T14:15:22Z",
  "permissions": [
    {
      "objections": [null],
      "approvalSteps": [null],
      "roomBooking": null
    }
  ],
  "society": {
    "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
    "name": "string",
    "abbreviation": "string"
  },
  "creator": {
    "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
    "name": "string",
    "email": "string",
    "role": "ADMIN"
  }
}
```

### Responses

| HTTP Status Code | Meaning                                                        | Description                                                                                            | Data schema           |
| ---------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------- |
| 200              | [OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)        | Event details retrieved (includes nested permissions with objections, approval steps and room booking) | Inline                |
| 404              | [Not Found](https://tools.ietf.org/html/rfc7231#section-6.5.4) | Not Found                                                                                              | [Error](#schemaerror) |

### Responses Data Schema

#### Enum

| Name       | Value             |
| ---------- | ----------------- |
| status     | DRAFT             |
| status     | SUBMITTED         |
| status     | FACULTY_APPROVED  |
| status     | BUDGET_APPROVED   |
| status     | CONFIRMED         |
| status     | REJECTED          |
| status     | REVISION_REQUIRED |
| type       | DESK              |
| type       | LATE              |
| type       | GENERAL           |
| status     | DRAFT             |
| status     | SUBMITTED         |
| status     | FACULTY_APPROVED  |
| status     | BUDGET_APPROVED   |
| status     | CONFIRMED         |
| status     | REJECTED          |
| status     | REVISION_REQUIRED |
| fromStatus | DRAFT             |
| fromStatus | SUBMITTED         |
| fromStatus | FACULTY_APPROVED  |
| fromStatus | BUDGET_APPROVED   |
| fromStatus | CONFIRMED         |
| fromStatus | REJECTED          |
| fromStatus | REVISION_REQUIRED |
| toStatus   | DRAFT             |
| toStatus   | SUBMITTED         |
| toStatus   | FACULTY_APPROVED  |
| toStatus   | BUDGET_APPROVED   |
| toStatus   | CONFIRMED         |
| toStatus   | REJECTED          |
| toStatus   | REVISION_REQUIRED |
| role       | ADMIN             |
| role       | DOSA              |
| role       | PA                |
| role       | SOCIETY_FACULTY   |
| role       | SOCIETY_EB        |
| status     | PENDING           |
| status     | CONFIRMED         |
| status     | CANCELLED         |
| role       | ADMIN             |
| role       | DOSA              |
| role       | PA                |
| role       | SOCIETY_FACULTY   |
| role       | SOCIETY_EB        |

HTTP Status Code **404**

| Name      | Type   | Required | Restrictions | Title | description |
| --------- | ------ | -------- | ------------ | ----- | ----------- |
| » code    | string | false    | none         |       | none        |
| » message | string | false    | none         |       | none        |

## PATCH Update event

PATCH /events/{id}

Only the event creator can update the event (ADMIN has full access via role checks)

> Body Parameters

```json
{
  "name": "RoboWars 2026",
  "tags": ["technical", "robotics", "workshop", "featured"],
  "targetYears": [1, 2, 3, 4],
  "venue": "Main Auditorium",
  "dateFrom": "2026-03-15",
  "dateTo": "2026-03-16",
  "timeFrom": "09:00",
  "timeTo": "18:00",
  "tentativeBudget": 50000,
  "purpose": "Annual inter-college robotics competition with workshops and guest lectures"
}
```

### Params

| Name | Location | Type                        | Required | Description |
| ---- | -------- | --------------------------- | -------- | ----------- |
| id   | path     | string(uuid)                | yes      | none        |
| body | body     | [EventReq](#schemaeventreq) | no       | none        |

> Response Examples

> 200 Response

```json
{
  "name": "RoboWars 2026",
  "tags": ["technical", "robotics", "workshop", "featured"],
  "targetYears": [1, 2, 3, 4],
  "venue": "Main Auditorium",
  "dateFrom": "2026-03-15",
  "dateTo": "2026-03-16",
  "timeFrom": "09:00",
  "timeTo": "18:00",
  "tentativeBudget": 50000,
  "purpose": "Annual inter-college robotics competition with workshops and guest lectures",
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "societyId": "c64fbaf3-935b-41f4-a85c-015928164d8a",
  "status": "DRAFT",
  "createdByUserId": "4d2aef9a-17b0-44e6-902e-616812033620",
  "createdAt": "2019-08-24T14:15:22Z",
  "updatedAt": "2019-08-24T14:15:22Z"
}
```

### Responses

| HTTP Status Code | Meaning                                                        | Description                          | Data schema                   |
| ---------------- | -------------------------------------------------------------- | ------------------------------------ | ----------------------------- |
| 200              | [OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)        | Event updated                        | [EventResp](#schemaeventresp) |
| 403              | [Forbidden](https://tools.ietf.org/html/rfc7231#section-6.5.3) | Forbidden - Insufficient permissions | [Error](#schemaerror)         |
| 404              | [Not Found](https://tools.ietf.org/html/rfc7231#section-6.5.4) | Not Found                            | [Error](#schemaerror)         |

## DELETE Delete event

DELETE /events/{id}

Only the event creator, ADMIN, or DOSA can delete the event

### Params

| Name | Location | Type         | Required | Description |
| ---- | -------- | ------------ | -------- | ----------- |
| id   | path     | string(uuid) | yes      | none        |

> Response Examples

> 403 Response

```json
{
  "code": "string",
  "message": "string"
}
```

### Responses

| HTTP Status Code | Meaning                                                         | Description                          | Data schema           |
| ---------------- | --------------------------------------------------------------- | ------------------------------------ | --------------------- |
| 204              | [No Content](https://tools.ietf.org/html/rfc7231#section-6.3.5) | Event deleted (or already not found) | None                  |
| 403              | [Forbidden](https://tools.ietf.org/html/rfc7231#section-6.5.3)  | Forbidden - Insufficient permissions | [Error](#schemaerror) |

## GET List permissions (paginated)

GET /permissions

### Params

| Name      | Location | Type                                    | Required | Description                     |
| --------- | -------- | --------------------------------------- | -------- | ------------------------------- |
| page      | query    | integer                                 | no       | none                            |
| limit     | query    | integer                                 | no       | none                            |
| status    | query    | [Status](#schemastatus)                 | no       | none                            |
| type      | query    | [PermissionType](#schemapermissiontype) | no       | none                            |
| societyId | query    | string(uuid)                            | no       | Filter by society (admins only) |

#### Enum

| Name   | Value             |
| ------ | ----------------- |
| status | DRAFT             |
| status | SUBMITTED         |
| status | FACULTY_APPROVED  |
| status | BUDGET_APPROVED   |
| status | CONFIRMED         |
| status | REJECTED          |
| status | REVISION_REQUIRED |
| type   | DESK              |
| type   | LATE              |
| type   | GENERAL           |

> Response Examples

> 200 Response

```json
{
  "data": [
    {
      "eventId": "d6703cc8-9e79-415d-ac03-a4dc7f6ab43c",
      "type": "DESK",
      "venue": "string",
      "dateFrom": "2019-08-24",
      "dateTo": "2019-08-24",
      "timeFrom": "14:15:22Z",
      "timeTo": "14:15:22Z",
      "documentUrl": "http://example.com",
      "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
      "societyId": "c64fbaf3-935b-41f4-a85c-015928164d8a",
      "status": "DRAFT",
      "createdByUserId": "4d2aef9a-17b0-44e6-902e-616812033620",
      "lastModifiedByUserId": "f76a0bf2-8bc5-420d-b42c-d9b836608867",
      "createdAt": "2019-08-24T14:15:22Z",
      "updatedAt": "2019-08-24T14:15:22Z"
    }
  ],
  "meta": {
    "page": 0,
    "limit": 0,
    "total": 0
  }
}
```

### Responses

| HTTP Status Code | Meaning                                                 | Description               | Data schema                                       |
| ---------------- | ------------------------------------------------------- | ------------------------- | ------------------------------------------------- |
| 200              | [OK](https://tools.ietf.org/html/rfc7231#section-6.3.1) | Paginated permission list | [PagedPermissionResp](#schemapagedpermissionresp) |

## POST Create permission request

POST /permissions

Creates a permission for the authenticated user's society. societyId, createdByUserId, and lastModifiedByUserId are derived from JWT.

> Body Parameters

```json
{
  "eventId": "d6703cc8-9e79-415d-ac03-a4dc7f6ab43c",
  "type": "DESK",
  "venue": "string",
  "dateFrom": "2019-08-24",
  "dateTo": "2019-08-24",
  "timeFrom": "14:15:22Z",
  "timeTo": "14:15:22Z",
  "documentUrl": "http://example.com"
}
```

### Params

| Name | Location | Type                                  | Required | Description |
| ---- | -------- | ------------------------------------- | -------- | ----------- |
| body | body     | [PermissionReq](#schemapermissionreq) | yes      | none        |

> Response Examples

> 201 Response

```json
{
  "eventId": "d6703cc8-9e79-415d-ac03-a4dc7f6ab43c",
  "type": "DESK",
  "venue": "string",
  "dateFrom": "2019-08-24",
  "dateTo": "2019-08-24",
  "timeFrom": "14:15:22Z",
  "timeTo": "14:15:22Z",
  "documentUrl": "http://example.com",
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "societyId": "c64fbaf3-935b-41f4-a85c-015928164d8a",
  "status": "DRAFT",
  "createdByUserId": "4d2aef9a-17b0-44e6-902e-616812033620",
  "lastModifiedByUserId": "f76a0bf2-8bc5-420d-b42c-d9b836608867",
  "createdAt": "2019-08-24T14:15:22Z",
  "updatedAt": "2019-08-24T14:15:22Z"
}
```

### Responses

| HTTP Status Code | Meaning                                                        | Description                       | Data schema                             |
| ---------------- | -------------------------------------------------------------- | --------------------------------- | --------------------------------------- |
| 201              | [Created](https://tools.ietf.org/html/rfc7231#section-6.3.2)   | Permission created                | [PermissionResp](#schemapermissionresp) |
| 403              | [Forbidden](https://tools.ietf.org/html/rfc7231#section-6.5.3) | User does not belong to a society | [Error](#schemaerror)                   |

## GET Get permission details

GET /permissions/{id}

### Params

| Name | Location | Type         | Required | Description |
| ---- | -------- | ------------ | -------- | ----------- |
| id   | path     | string(uuid) | yes      | none        |

> Response Examples

> 200 Response

```json
{
  "eventId": "d6703cc8-9e79-415d-ac03-a4dc7f6ab43c",
  "type": "DESK",
  "venue": "string",
  "dateFrom": "2019-08-24",
  "dateTo": "2019-08-24",
  "timeFrom": "14:15:22Z",
  "timeTo": "14:15:22Z",
  "documentUrl": "http://example.com",
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "societyId": "c64fbaf3-935b-41f4-a85c-015928164d8a",
  "status": "DRAFT",
  "createdByUserId": "4d2aef9a-17b0-44e6-902e-616812033620",
  "lastModifiedByUserId": "f76a0bf2-8bc5-420d-b42c-d9b836608867",
  "createdAt": "2019-08-24T14:15:22Z",
  "updatedAt": "2019-08-24T14:15:22Z",
  "society": {
    "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
    "name": "string",
    "abbreviation": "string"
  },
  "creator": {
    "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
    "name": "string",
    "email": "string",
    "role": "ADMIN"
  },
  "modifier": {
    "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
    "name": "string",
    "email": "string",
    "role": "ADMIN"
  },
  "event": {
    "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
    "name": "string",
    "tags": ["technical", "robotics", "competition"],
    "status": "DRAFT"
  },
  "objections": [
    {
      "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
      "permissionId": "d5850203-7a23-4b4d-8f1b-99d510b781d3",
      "raisedById": "88051082-c814-4672-80e4-f5d3dba79a58",
      "comment": "string",
      "raisedAt": "2019-08-24T14:15:22Z",
      "cededAt": "2019-08-24T14:15:22Z"
    }
  ],
  "approvalSteps": [
    {
      "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
      "permissionId": "d5850203-7a23-4b4d-8f1b-99d510b781d3",
      "fromStatus": "DRAFT",
      "toStatus": "DRAFT",
      "decidedByUserId": "50695f08-879f-48d8-bb8b-de4dfb5c05c1",
      "decider": {
        "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
        "name": "string",
        "email": "string",
        "role": "["
      },
      "comment": "string",
      "createdAt": "2019-08-24T14:15:22Z"
    }
  ],
  "roomBooking": {
    "roomId": null,
    "permissionId": null,
    "dateFrom": null,
    "dateTo": null,
    "timeFrom": null,
    "timeTo": null,
    "id": null,
    "room": null,
    "status": null,
    "createdAt": null,
    "updatedAt": null
  }
}
```

### Responses

| HTTP Status Code | Meaning                                                        | Description                  | Data schema           |
| ---------------- | -------------------------------------------------------------- | ---------------------------- | --------------------- |
| 200              | [OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)        | Permission details retrieved | Inline                |
| 404              | [Not Found](https://tools.ietf.org/html/rfc7231#section-6.5.4) | Not Found                    | [Error](#schemaerror) |

### Responses Data Schema

#### Enum

| Name       | Value             |
| ---------- | ----------------- |
| type       | DESK              |
| type       | LATE              |
| type       | GENERAL           |
| status     | DRAFT             |
| status     | SUBMITTED         |
| status     | FACULTY_APPROVED  |
| status     | BUDGET_APPROVED   |
| status     | CONFIRMED         |
| status     | REJECTED          |
| status     | REVISION_REQUIRED |
| role       | ADMIN             |
| role       | DOSA              |
| role       | PA                |
| role       | SOCIETY_FACULTY   |
| role       | SOCIETY_EB        |
| role       | ADMIN             |
| role       | DOSA              |
| role       | PA                |
| role       | SOCIETY_FACULTY   |
| role       | SOCIETY_EB        |
| status     | DRAFT             |
| status     | SUBMITTED         |
| status     | FACULTY_APPROVED  |
| status     | BUDGET_APPROVED   |
| status     | CONFIRMED         |
| status     | REJECTED          |
| status     | REVISION_REQUIRED |
| fromStatus | DRAFT             |
| fromStatus | SUBMITTED         |
| fromStatus | FACULTY_APPROVED  |
| fromStatus | BUDGET_APPROVED   |
| fromStatus | CONFIRMED         |
| fromStatus | REJECTED          |
| fromStatus | REVISION_REQUIRED |
| toStatus   | DRAFT             |
| toStatus   | SUBMITTED         |
| toStatus   | FACULTY_APPROVED  |
| toStatus   | BUDGET_APPROVED   |
| toStatus   | CONFIRMED         |
| toStatus   | REJECTED          |
| toStatus   | REVISION_REQUIRED |
| role       | ADMIN             |
| role       | DOSA              |
| role       | PA                |
| role       | SOCIETY_FACULTY   |
| role       | SOCIETY_EB        |

HTTP Status Code **404**

| Name      | Type   | Required | Restrictions | Title | description |
| --------- | ------ | -------- | ------------ | ----- | ----------- |
| » code    | string | false    | none         |       | none        |
| » message | string | false    | none         |       | none        |

## PATCH Update permission

PATCH /permissions/{id}

Only the permission creator or society admins can update. lastModifiedByUserId is updated from JWT.

> Body Parameters

```json
{
  "eventId": "d6703cc8-9e79-415d-ac03-a4dc7f6ab43c",
  "type": "DESK",
  "venue": "string",
  "dateFrom": "2019-08-24",
  "dateTo": "2019-08-24",
  "timeFrom": "14:15:22Z",
  "timeTo": "14:15:22Z",
  "documentUrl": "http://example.com"
}
```

### Params

| Name | Location | Type                                  | Required | Description |
| ---- | -------- | ------------------------------------- | -------- | ----------- |
| id   | path     | string(uuid)                          | yes      | none        |
| body | body     | [PermissionReq](#schemapermissionreq) | no       | none        |

> Response Examples

> 200 Response

```json
{
  "eventId": "d6703cc8-9e79-415d-ac03-a4dc7f6ab43c",
  "type": "DESK",
  "venue": "string",
  "dateFrom": "2019-08-24",
  "dateTo": "2019-08-24",
  "timeFrom": "14:15:22Z",
  "timeTo": "14:15:22Z",
  "documentUrl": "http://example.com",
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "societyId": "c64fbaf3-935b-41f4-a85c-015928164d8a",
  "status": "DRAFT",
  "createdByUserId": "4d2aef9a-17b0-44e6-902e-616812033620",
  "lastModifiedByUserId": "f76a0bf2-8bc5-420d-b42c-d9b836608867",
  "createdAt": "2019-08-24T14:15:22Z",
  "updatedAt": "2019-08-24T14:15:22Z"
}
```

### Responses

| HTTP Status Code | Meaning                                                        | Description                          | Data schema                             |
| ---------------- | -------------------------------------------------------------- | ------------------------------------ | --------------------------------------- |
| 200              | [OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)        | Permission updated                   | [PermissionResp](#schemapermissionresp) |
| 403              | [Forbidden](https://tools.ietf.org/html/rfc7231#section-6.5.3) | Forbidden - Insufficient permissions | [Error](#schemaerror)                   |

## POST Approve or transition permission status

POST /permissions/{id}/approval

Creates an approval step. Only authorized roles (DOSA, PA, ADMIN, SOCIETY_FACULTY) can approve. decidedByUserId is derived from JWT.

> Body Parameters

```json
{
  "toStatus": "DRAFT",
  "comment": "string"
}
```

### Params

| Name | Location | Type                                      | Required | Description |
| ---- | -------- | ----------------------------------------- | -------- | ----------- |
| id   | path     | string(uuid)                              | yes      | none        |
| body | body     | [ApprovalStepReq](#schemaapprovalstepreq) | yes      | none        |

> Response Examples

> 201 Response

```json
{
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "permissionId": "d5850203-7a23-4b4d-8f1b-99d510b781d3",
  "fromStatus": "DRAFT",
  "toStatus": "DRAFT",
  "decidedByUserId": "50695f08-879f-48d8-bb8b-de4dfb5c05c1",
  "decider": {
    "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
    "name": "string",
    "email": "string",
    "role": "ADMIN"
  },
  "comment": "string",
  "createdAt": "2019-08-24T14:15:22Z"
}
```

### Responses

| HTTP Status Code | Meaning                                                        | Description                          | Data schema                                 |
| ---------------- | -------------------------------------------------------------- | ------------------------------------ | ------------------------------------------- |
| 201              | [Created](https://tools.ietf.org/html/rfc7231#section-6.3.2)   | Approval step created                | [ApprovalStepResp](#schemaapprovalstepresp) |
| 403              | [Forbidden](https://tools.ietf.org/html/rfc7231#section-6.5.3) | Forbidden - Insufficient permissions | [Error](#schemaerror)                       |

## POST Raise an objection against a permission

POST /permissions/{id}/objections

raisedById is derived from JWT

> Body Parameters

```json
{
  "comment": "string"
}
```

### Params

| Name | Location | Type                                | Required | Description |
| ---- | -------- | ----------------------------------- | -------- | ----------- |
| id   | path     | string(uuid)                        | yes      | none        |
| body | body     | [ObjectionReq](#schemaobjectionreq) | yes      | none        |

> Response Examples

> 201 Response

```json
{
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "permissionId": "d5850203-7a23-4b4d-8f1b-99d510b781d3",
  "raisedById": "88051082-c814-4672-80e4-f5d3dba79a58",
  "comment": "string",
  "raisedAt": "2019-08-24T14:15:22Z",
  "cededAt": "2019-08-24T14:15:22Z"
}
```

### Responses

| HTTP Status Code | Meaning                                                      | Description       | Data schema                           |
| ---------------- | ------------------------------------------------------------ | ----------------- | ------------------------------------- |
| 201              | [Created](https://tools.ietf.org/html/rfc7231#section-6.3.2) | Objection created | [ObjectionResp](#schemaobjectionresp) |

## GET List objections for a permission

GET /permissions/{id}/objections

### Params

| Name | Location | Type         | Required | Description |
| ---- | -------- | ------------ | -------- | ----------- |
| id   | path     | string(uuid) | yes      | none        |

> Response Examples

> 200 Response

```json
[
  {
    "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
    "permissionId": "d5850203-7a23-4b4d-8f1b-99d510b781d3",
    "raisedById": "88051082-c814-4672-80e4-f5d3dba79a58",
    "comment": "string",
    "raisedAt": "2019-08-24T14:15:22Z",
    "cededAt": "2019-08-24T14:15:22Z"
  }
]
```

### Responses

| HTTP Status Code | Meaning                                                 | Description    | Data schema |
| ---------------- | ------------------------------------------------------- | -------------- | ----------- |
| 200              | [OK](https://tools.ietf.org/html/rfc7231#section-6.3.1) | Objection list | Inline      |

### Responses Data Schema

HTTP Status Code **200**

| Name           | Type                                    | Required | Restrictions | Title | description                               |
| -------------- | --------------------------------------- | -------- | ------------ | ----- | ----------------------------------------- |
| _anonymous_    | [[ObjectionResp](#schemaobjectionresp)] | false    | none         |       | none                                      |
| » id           | string(uuid)                            | false    | none         |       | none                                      |
| » permissionId | string(uuid)                            | false    | none         |       | none                                      |
| » raisedById   | string(uuid)                            | false    | none         |       | none                                      |
| » comment      | string                                  | false    | none         |       | none                                      |
| » raisedAt     | string(date-time)                       | false    | none         |       | none                                      |
| » cededAt      | string(date-time)¦null                  | false    | none         |       | When the objection was resolved/withdrawn |

## POST Mark an objection as ceded (resolved)

POST /objections/{id}/cede

### Params

| Name | Location | Type         | Required | Description |
| ---- | -------- | ------------ | -------- | ----------- |
| id   | path     | string(uuid) | yes      | none        |

> Response Examples

> 200 Response

```json
{
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "permissionId": "d5850203-7a23-4b4d-8f1b-99d510b781d3",
  "raisedById": "88051082-c814-4672-80e4-f5d3dba79a58",
  "comment": "string",
  "raisedAt": "2019-08-24T14:15:22Z",
  "cededAt": "2019-08-24T14:15:22Z"
}
```

### Responses

| HTTP Status Code | Meaning                                                        | Description                          | Data schema                           |
| ---------------- | -------------------------------------------------------------- | ------------------------------------ | ------------------------------------- |
| 200              | [OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)        | Objection ceded                      | [ObjectionResp](#schemaobjectionresp) |
| 403              | [Forbidden](https://tools.ietf.org/html/rfc7231#section-6.5.3) | Forbidden - Insufficient permissions | [Error](#schemaerror)                 |

## GET List all rooms

GET /rooms

### Params

| Name     | Location | Type    | Required | Description |
| -------- | -------- | ------- | -------- | ----------- |
| page     | query    | integer | no       | none        |
| limit    | query    | integer | no       | none        |
| building | query    | string  | no       | none        |
| type     | query    | string  | no       | none        |

> Response Examples

> 200 Response

```json
{
  "data": [
    {
      "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
      "name": "string",
      "building": "string",
      "capacity": 0,
      "type": "string",
      "createdAt": "2019-08-24T14:15:22Z",
      "updatedAt": "2019-08-24T14:15:22Z"
    }
  ],
  "meta": {
    "page": 0,
    "limit": 0,
    "total": 0
  }
}
```

### Responses

| HTTP Status Code | Meaning                                                 | Description         | Data schema                           |
| ---------------- | ------------------------------------------------------- | ------------------- | ------------------------------------- |
| 200              | [OK](https://tools.ietf.org/html/rfc7231#section-6.3.1) | Paginated room list | [PagedRoomResp](#schemapagedroomresp) |

## GET List room bookings

GET /room-bookings

### Params

| Name     | Location | Type                                  | Required | Description |
| -------- | -------- | ------------------------------------- | -------- | ----------- |
| page     | query    | integer                               | no       | none        |
| limit    | query    | integer                               | no       | none        |
| roomId   | query    | string(uuid)                          | no       | none        |
| status   | query    | [BookingStatus](#schemabookingstatus) | no       | none        |
| dateFrom | query    | string(date)                          | no       | none        |
| dateTo   | query    | string(date)                          | no       | none        |

#### Enum

| Name   | Value     |
| ------ | --------- |
| status | PENDING   |
| status | CONFIRMED |
| status | CANCELLED |

> Response Examples

> 200 Response

```json
{
  "data": [
    {
      "roomId": "c3631f02-ff67-42b8-8775-18c47f52a678",
      "permissionId": "d5850203-7a23-4b4d-8f1b-99d510b781d3",
      "dateFrom": "2019-08-24",
      "dateTo": "2019-08-24",
      "timeFrom": "14:15:22Z",
      "timeTo": "14:15:22Z",
      "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
      "room": {
        "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
        "name": "string",
        "building": "string",
        "capacity": 0,
        "type": "string",
        "createdAt": "2019-08-24T14:15:22Z",
        "updatedAt": "2019-08-24T14:15:22Z"
      },
      "status": "PENDING",
      "createdAt": "2019-08-24T14:15:22Z",
      "updatedAt": "2019-08-24T14:15:22Z"
    }
  ],
  "meta": {
    "page": 0,
    "limit": 0,
    "total": 0
  }
}
```

### Responses

| HTTP Status Code | Meaning                                                 | Description            | Data schema                                         |
| ---------------- | ------------------------------------------------------- | ---------------------- | --------------------------------------------------- |
| 200              | [OK](https://tools.ietf.org/html/rfc7231#section-6.3.1) | Paginated booking list | [PagedRoomBookingResp](#schemapagedroombookingresp) |

## POST Create room booking (linked to a permission)

POST /room-bookings

Creates a booking linked to a permission. The permission must exist first.

> Body Parameters

```json
{
  "roomId": "c3631f02-ff67-42b8-8775-18c47f52a678",
  "permissionId": "d5850203-7a23-4b4d-8f1b-99d510b781d3",
  "dateFrom": "2019-08-24",
  "dateTo": "2019-08-24",
  "timeFrom": "14:15:22Z",
  "timeTo": "14:15:22Z"
}
```

### Params

| Name | Location | Type                                    | Required | Description |
| ---- | -------- | --------------------------------------- | -------- | ----------- |
| body | body     | [RoomBookingReq](#schemaroombookingreq) | yes      | none        |

> Response Examples

> 201 Response

```json
{
  "roomId": "c3631f02-ff67-42b8-8775-18c47f52a678",
  "permissionId": "d5850203-7a23-4b4d-8f1b-99d510b781d3",
  "dateFrom": "2019-08-24",
  "dateTo": "2019-08-24",
  "timeFrom": "14:15:22Z",
  "timeTo": "14:15:22Z",
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "room": {
    "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
    "name": "string",
    "building": "string",
    "capacity": 0,
    "type": "string",
    "createdAt": "2019-08-24T14:15:22Z",
    "updatedAt": "2019-08-24T14:15:22Z"
  },
  "status": "PENDING",
  "createdAt": "2019-08-24T14:15:22Z",
  "updatedAt": "2019-08-24T14:15:22Z"
}
```

### Responses

| HTTP Status Code | Meaning                                                       | Description                                                                | Data schema                               |
| ---------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------- |
| 201              | [Created](https://tools.ietf.org/html/rfc7231#section-6.3.2)  | Booking created                                                            | [RoomBookingResp](#schemaroombookingresp) |
| 409              | [Conflict](https://tools.ietf.org/html/rfc7231#section-6.5.8) | Room already booked for this time slot or permission already has a booking | [Error](#schemaerror)                     |

# Data Schema

<h2 id="tocS_Role">Role</h2>

<a id="schemarole"></a>
<a id="schema_Role"></a>
<a id="tocSrole"></a>
<a id="tocsrole"></a>

```json
"ADMIN"
```

- ADMIN: System administrator
- DOSA: Dean of Student Affairs
- PA: Program Administrator (handles budget approvals)
- SOCIETY_FACULTY: Faculty advisor for a society
- SOCIETY_EB: Society Executive Board member

### Attribute

| Name        | Type   | Required | Restrictions | Title | Description                                                                                                                                                                                                                            |
| ----------- | ------ | -------- | ------------ | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _anonymous_ | string | false    | none         |       | - ADMIN: System administrator<br />- DOSA: Dean of Student Affairs<br />- PA: Program Administrator (handles budget approvals)<br />- SOCIETY_FACULTY: Faculty advisor for a society<br />- SOCIETY_EB: Society Executive Board member |

#### Enum

| Name        | Value           |
| ----------- | --------------- |
| _anonymous_ | ADMIN           |
| _anonymous_ | DOSA            |
| _anonymous_ | PA              |
| _anonymous_ | SOCIETY_FACULTY |
| _anonymous_ | SOCIETY_EB      |

<h2 id="tocS_Status">Status</h2>

<a id="schemastatus"></a>
<a id="schema_Status"></a>
<a id="tocSstatus"></a>
<a id="tocsstatus"></a>

```json
"DRAFT"
```

Workflow states:

- DRAFT: Initial state, being prepared
- SUBMITTED: Submitted to faculty for review
- FACULTY_APPROVED: Faculty approved, awaiting PA budget approval
- BUDGET_APPROVED: PA approved budget, awaiting DOSA final approval
- CONFIRMED: Final approval, fully confirmed
- REJECTED: Terminal rejection state
- REVISION_REQUIRED: Sent back to EB for revisions

### Attribute

| Name        | Type   | Required | Restrictions | Title | Description                                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------- | ------ | -------- | ------------ | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| _anonymous_ | string | false    | none         |       | Workflow states:<br />- DRAFT: Initial state, being prepared<br />- SUBMITTED: Submitted to faculty for review<br />- FACULTY_APPROVED: Faculty approved, awaiting PA budget approval<br />- BUDGET_APPROVED: PA approved budget, awaiting DOSA final approval<br />- CONFIRMED: Final approval, fully confirmed<br />- REJECTED: Terminal rejection state<br />- REVISION_REQUIRED: Sent back to EB for revisions |

#### Enum

| Name        | Value             |
| ----------- | ----------------- |
| _anonymous_ | DRAFT             |
| _anonymous_ | SUBMITTED         |
| _anonymous_ | FACULTY_APPROVED  |
| _anonymous_ | BUDGET_APPROVED   |
| _anonymous_ | CONFIRMED         |
| _anonymous_ | REJECTED          |
| _anonymous_ | REVISION_REQUIRED |

<h2 id="tocS_PermissionType">PermissionType</h2>

<a id="schemapermissiontype"></a>
<a id="schema_PermissionType"></a>
<a id="tocSpermissiontype"></a>
<a id="tocspermissiontype"></a>

```json
"DESK"
```

### Attribute

| Name        | Type   | Required | Restrictions | Title | Description |
| ----------- | ------ | -------- | ------------ | ----- | ----------- |
| _anonymous_ | string | false    | none         |       | none        |

#### Enum

| Name        | Value   |
| ----------- | ------- |
| _anonymous_ | DESK    |
| _anonymous_ | LATE    |
| _anonymous_ | GENERAL |

<h2 id="tocS_BookingStatus">BookingStatus</h2>

<a id="schemabookingstatus"></a>
<a id="schema_BookingStatus"></a>
<a id="tocSbookingstatus"></a>
<a id="tocsbookingstatus"></a>

```json
"PENDING"
```

### Attribute

| Name        | Type   | Required | Restrictions | Title | Description |
| ----------- | ------ | -------- | ------------ | ----- | ----------- |
| _anonymous_ | string | false    | none         |       | none        |

#### Enum

| Name        | Value     |
| ----------- | --------- |
| _anonymous_ | PENDING   |
| _anonymous_ | CONFIRMED |
| _anonymous_ | CANCELLED |

<h2 id="tocS_Error">Error</h2>

<a id="schemaerror"></a>
<a id="schema_Error"></a>
<a id="tocSerror"></a>
<a id="tocserror"></a>

```json
{
  "code": "string",
  "message": "string"
}
```

### Attribute

| Name    | Type   | Required | Restrictions | Title | Description |
| ------- | ------ | -------- | ------------ | ----- | ----------- |
| code    | string | false    | none         |       | none        |
| message | string | false    | none         |       | none        |

<h2 id="tocS_LoginReq">LoginReq</h2>

<a id="schemaloginreq"></a>
<a id="schema_LoginReq"></a>
<a id="tocSloginreq"></a>
<a id="tocsloginreq"></a>

```json
{
  "email": "user@example.com",
  "password": "string"
}
```

### Attribute

| Name     | Type          | Required | Restrictions | Title | Description |
| -------- | ------------- | -------- | ------------ | ----- | ----------- |
| email    | string(email) | true     | none         |       | none        |
| password | string        | true     | none         |       | none        |

<h2 id="tocS_LoginResp">LoginResp</h2>

<a id="schemaloginresp"></a>
<a id="schema_LoginResp"></a>
<a id="tocSloginresp"></a>
<a id="tocsloginresp"></a>

```json
{
  "token": "string",
  "userId": "2c4a230c-5085-4924-a3e1-25fb4fc5965b",
  "email": "string",
  "role": "ADMIN",
  "societyId": "c64fbaf3-935b-41f4-a85c-015928164d8a"
}
```

### Attribute

| Name      | Type                | Required | Restrictions | Title | Description                                                                                                                                                                                                                            |
| --------- | ------------------- | -------- | ------------ | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| token     | string              | false    | none         |       | JWT token containing userId, email, role, societyId                                                                                                                                                                                    |
| userId    | string(uuid)        | false    | none         |       | none                                                                                                                                                                                                                                   |
| email     | string              | false    | none         |       | none                                                                                                                                                                                                                                   |
| role      | [Role](#schemarole) | false    | none         |       | - ADMIN: System administrator<br />- DOSA: Dean of Student Affairs<br />- PA: Program Administrator (handles budget approvals)<br />- SOCIETY_FACULTY: Faculty advisor for a society<br />- SOCIETY_EB: Society Executive Board member |
| societyId | string(uuid)¦null   | false    | none         |       | Present only for society members                                                                                                                                                                                                       |

<h2 id="tocS_UserBasic">UserBasic</h2>

<a id="schemauserbasic"></a>
<a id="schema_UserBasic"></a>
<a id="tocSuserbasic"></a>
<a id="tocsuserbasic"></a>

```json
{
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "name": "string",
  "email": "string",
  "role": "ADMIN"
}
```

### Attribute

| Name  | Type                | Required | Restrictions | Title | Description                                                                                                                                                                                                                            |
| ----- | ------------------- | -------- | ------------ | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id    | string(uuid)        | false    | none         |       | none                                                                                                                                                                                                                                   |
| name  | string              | false    | none         |       | none                                                                                                                                                                                                                                   |
| email | string              | false    | none         |       | none                                                                                                                                                                                                                                   |
| role  | [Role](#schemarole) | false    | none         |       | - ADMIN: System administrator<br />- DOSA: Dean of Student Affairs<br />- PA: Program Administrator (handles budget approvals)<br />- SOCIETY_FACULTY: Faculty advisor for a society<br />- SOCIETY_EB: Society Executive Board member |

<h2 id="tocS_SocietyBasic">SocietyBasic</h2>

<a id="schemasocietybasic"></a>
<a id="schema_SocietyBasic"></a>
<a id="tocSsocietybasic"></a>
<a id="tocssocietybasic"></a>

```json
{
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "name": "string",
  "abbreviation": "string"
}
```

### Attribute

| Name         | Type         | Required | Restrictions | Title | Description |
| ------------ | ------------ | -------- | ------------ | ----- | ----------- |
| id           | string(uuid) | false    | none         |       | none        |
| name         | string       | false    | none         |       | none        |
| abbreviation | string       | false    | none         |       | none        |

<h2 id="tocS_EventBasic">EventBasic</h2>

<a id="schemaeventbasic"></a>
<a id="schema_EventBasic"></a>
<a id="tocSeventbasic"></a>
<a id="tocseventbasic"></a>

```json
{
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "name": "string",
  "tags": ["technical", "robotics", "competition"],
  "status": "DRAFT"
}
```

### Attribute

| Name   | Type                    | Required | Restrictions | Title | Description                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------ | ----------------------- | -------- | ------------ | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| id     | string(uuid)            | false    | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |
| name   | string                  | false    | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |
| tags   | [string]                | false    | none         |       | Tags associated with the event                                                                                                                                                                                                                                                                                                                                                                                     |
| status | [Status](#schemastatus) | false    | none         |       | Workflow states:<br />- DRAFT: Initial state, being prepared<br />- SUBMITTED: Submitted to faculty for review<br />- FACULTY_APPROVED: Faculty approved, awaiting PA budget approval<br />- BUDGET_APPROVED: PA approved budget, awaiting DOSA final approval<br />- CONFIRMED: Final approval, fully confirmed<br />- REJECTED: Terminal rejection state<br />- REVISION_REQUIRED: Sent back to EB for revisions |

<h2 id="tocS_EventReq">EventReq</h2>

<a id="schemaeventreq"></a>
<a id="schema_EventReq"></a>
<a id="tocSeventreq"></a>
<a id="tocseventreq"></a>

```json
{
  "name": "RoboWars 2026",
  "tags": ["technical", "robotics", "workshop", "featured"],
  "targetYears": [1, 2, 3, 4],
  "venue": "Main Auditorium",
  "dateFrom": "2026-03-15",
  "dateTo": "2026-03-16",
  "timeFrom": "09:00",
  "timeTo": "18:00",
  "tentativeBudget": 50000,
  "purpose": "Annual inter-college robotics competition with workshops and guest lectures"
}
```

Frontend does NOT send societyId or createdByUserId - these are derived from JWT

### Attribute

| Name            | Type                | Required | Restrictions | Title | Description                                                                                                                                                                                                                         |
| --------------- | ------------------- | -------- | ------------ | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| name            | string              | true     | none         |       | none                                                                                                                                                                                                                                |
| tags            | [string]            | false    | none         |       | Flexible tags for categorization, search, and filtering.<br />Suggested common tags: technical, cultural, sports, social, workshop, guest-lecture, competition, hackathon, fest, featured, inter-college, intra-college, fundraiser |
| targetYears     | [integer]           | true     | none         |       | Target academic years for the event (e.g., [1, 2, 3, 4])                                                                                                                                                                            |
| venue           | string¦null         | false    | none         |       | none                                                                                                                                                                                                                                |
| dateFrom        | string(date)        | true     | none         |       | none                                                                                                                                                                                                                                |
| dateTo          | string(date)        | true     | none         |       | none                                                                                                                                                                                                                                |
| timeFrom        | string(time)¦null   | false    | none         |       | none                                                                                                                                                                                                                                |
| timeTo          | string(time)¦null   | false    | none         |       | none                                                                                                                                                                                                                                |
| tentativeBudget | number(double)¦null | false    | none         |       | Estimated budget for PA approval                                                                                                                                                                                                    |
| purpose         | string¦null         | false    | none         |       | none                                                                                                                                                                                                                                |

<h2 id="tocS_EventResp">EventResp</h2>

<a id="schemaeventresp"></a>
<a id="schema_EventResp"></a>
<a id="tocSeventresp"></a>
<a id="tocseventresp"></a>

```json
{
  "name": "RoboWars 2026",
  "tags": ["technical", "robotics", "workshop", "featured"],
  "targetYears": [1, 2, 3, 4],
  "venue": "Main Auditorium",
  "dateFrom": "2026-03-15",
  "dateTo": "2026-03-16",
  "timeFrom": "09:00",
  "timeTo": "18:00",
  "tentativeBudget": 50000,
  "purpose": "Annual inter-college robotics competition with workshops and guest lectures",
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "societyId": "c64fbaf3-935b-41f4-a85c-015928164d8a",
  "status": "DRAFT",
  "createdByUserId": "4d2aef9a-17b0-44e6-902e-616812033620",
  "createdAt": "2019-08-24T14:15:22Z",
  "updatedAt": "2019-08-24T14:15:22Z"
}
```

### Attribute

allOf

| Name        | Type                        | Required | Restrictions | Title | Description                                                                      |
| ----------- | --------------------------- | -------- | ------------ | ----- | -------------------------------------------------------------------------------- |
| _anonymous_ | [EventReq](#schemaeventreq) | false    | none         |       | Frontend does NOT send societyId or createdByUserId - these are derived from JWT |

and

| Name              | Type                    | Required | Restrictions | Title | Description                                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------- | ----------------------- | -------- | ------------ | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| _anonymous_       | object                  | false    | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |
| » id              | string(uuid)            | true     | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |
| » societyId       | string(uuid)            | true     | none         |       | Backend sets this from JWT                                                                                                                                                                                                                                                                                                                                                                                         |
| » status          | [Status](#schemastatus) | true     | none         |       | Workflow states:<br />- DRAFT: Initial state, being prepared<br />- SUBMITTED: Submitted to faculty for review<br />- FACULTY_APPROVED: Faculty approved, awaiting PA budget approval<br />- BUDGET_APPROVED: PA approved budget, awaiting DOSA final approval<br />- CONFIRMED: Final approval, fully confirmed<br />- REJECTED: Terminal rejection state<br />- REVISION_REQUIRED: Sent back to EB for revisions |
| » createdByUserId | string(uuid)            | true     | none         |       | Backend sets this from JWT                                                                                                                                                                                                                                                                                                                                                                                         |
| » createdAt       | string(date-time)       | true     | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |
| » updatedAt       | string(date-time)       | true     | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |

<h2 id="tocS_PermissionReq">PermissionReq</h2>

<a id="schemapermissionreq"></a>
<a id="schema_PermissionReq"></a>
<a id="tocSpermissionreq"></a>
<a id="tocspermissionreq"></a>

```json
{
  "eventId": "d6703cc8-9e79-415d-ac03-a4dc7f6ab43c",
  "type": "DESK",
  "venue": "string",
  "dateFrom": "2019-08-24",
  "dateTo": "2019-08-24",
  "timeFrom": "14:15:22Z",
  "timeTo": "14:15:22Z",
  "documentUrl": "http://example.com"
}
```

Frontend does NOT send societyId, createdByUserId, or lastModifiedByUserId - these are derived from JWT

### Attribute

| Name        | Type                                    | Required | Restrictions | Title | Description               |
| ----------- | --------------------------------------- | -------- | ------------ | ----- | ------------------------- |
| eventId     | string(uuid)¦null                       | false    | none         |       | Optional link to an event |
| type        | [PermissionType](#schemapermissiontype) | true     | none         |       | none                      |
| venue       | string¦null                             | false    | none         |       | none                      |
| dateFrom    | string(date)                            | true     | none         |       | none                      |
| dateTo      | string(date)                            | true     | none         |       | none                      |
| timeFrom    | string(time)¦null                       | false    | none         |       | none                      |
| timeTo      | string(time)¦null                       | false    | none         |       | none                      |
| documentUrl | string(uri)¦null                        | false    | none         |       | none                      |

<h2 id="tocS_PermissionResp">PermissionResp</h2>

<a id="schemapermissionresp"></a>
<a id="schema_PermissionResp"></a>
<a id="tocSpermissionresp"></a>
<a id="tocspermissionresp"></a>

```json
{
  "eventId": "d6703cc8-9e79-415d-ac03-a4dc7f6ab43c",
  "type": "DESK",
  "venue": "string",
  "dateFrom": "2019-08-24",
  "dateTo": "2019-08-24",
  "timeFrom": "14:15:22Z",
  "timeTo": "14:15:22Z",
  "documentUrl": "http://example.com",
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "societyId": "c64fbaf3-935b-41f4-a85c-015928164d8a",
  "status": "DRAFT",
  "createdByUserId": "4d2aef9a-17b0-44e6-902e-616812033620",
  "lastModifiedByUserId": "f76a0bf2-8bc5-420d-b42c-d9b836608867",
  "createdAt": "2019-08-24T14:15:22Z",
  "updatedAt": "2019-08-24T14:15:22Z"
}
```

### Attribute

allOf

| Name        | Type                                  | Required | Restrictions | Title | Description                                                                                             |
| ----------- | ------------------------------------- | -------- | ------------ | ----- | ------------------------------------------------------------------------------------------------------- |
| _anonymous_ | [PermissionReq](#schemapermissionreq) | false    | none         |       | Frontend does NOT send societyId, createdByUserId, or lastModifiedByUserId - these are derived from JWT |

and

| Name                   | Type                    | Required | Restrictions | Title | Description                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---------------------- | ----------------------- | -------- | ------------ | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| _anonymous_            | object                  | false    | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |
| » id                   | string(uuid)            | true     | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |
| » societyId            | string(uuid)            | true     | none         |       | Backend sets this from JWT                                                                                                                                                                                                                                                                                                                                                                                         |
| » status               | [Status](#schemastatus) | true     | none         |       | Workflow states:<br />- DRAFT: Initial state, being prepared<br />- SUBMITTED: Submitted to faculty for review<br />- FACULTY_APPROVED: Faculty approved, awaiting PA budget approval<br />- BUDGET_APPROVED: PA approved budget, awaiting DOSA final approval<br />- CONFIRMED: Final approval, fully confirmed<br />- REJECTED: Terminal rejection state<br />- REVISION_REQUIRED: Sent back to EB for revisions |
| » createdByUserId      | string(uuid)            | true     | none         |       | Backend sets this from JWT                                                                                                                                                                                                                                                                                                                                                                                         |
| » lastModifiedByUserId | string(uuid)            | true     | none         |       | Backend sets this from JWT on create/update                                                                                                                                                                                                                                                                                                                                                                        |
| » createdAt            | string(date-time)       | true     | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |
| » updatedAt            | string(date-time)       | true     | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |

<h2 id="tocS_ApprovalStepReq">ApprovalStepReq</h2>

<a id="schemaapprovalstepreq"></a>
<a id="schema_ApprovalStepReq"></a>
<a id="tocSapprovalstepreq"></a>
<a id="tocsapprovalstepreq"></a>

```json
{
  "toStatus": "DRAFT",
  "comment": "string"
}
```

decidedByUserId is derived from JWT. fromStatus is the current permission status.

### Attribute

| Name     | Type                    | Required | Restrictions | Title | Description                              |
| -------- | ----------------------- | -------- | ------------ | ----- | ---------------------------------------- |
| toStatus | [Status](#schemastatus) | true     | none         |       | Target status to transition to           |
| comment  | string¦null             | false    | none         |       | Optional comment explaining the decision |

<h2 id="tocS_ApprovalStepResp">ApprovalStepResp</h2>

<a id="schemaapprovalstepresp"></a>
<a id="schema_ApprovalStepResp"></a>
<a id="tocSapprovalstepresp"></a>
<a id="tocsapprovalstepresp"></a>

```json
{
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "permissionId": "d5850203-7a23-4b4d-8f1b-99d510b781d3",
  "fromStatus": "DRAFT",
  "toStatus": "DRAFT",
  "decidedByUserId": "50695f08-879f-48d8-bb8b-de4dfb5c05c1",
  "decider": {
    "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
    "name": "string",
    "email": "string",
    "role": "ADMIN"
  },
  "comment": "string",
  "createdAt": "2019-08-24T14:15:22Z"
}
```

### Attribute

| Name            | Type                          | Required | Restrictions | Title | Description                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------- | ----------------------------- | -------- | ------------ | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| id              | string(uuid)                  | false    | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |
| permissionId    | string(uuid)                  | false    | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |
| fromStatus      | [Status](#schemastatus)       | false    | none         |       | Workflow states:<br />- DRAFT: Initial state, being prepared<br />- SUBMITTED: Submitted to faculty for review<br />- FACULTY_APPROVED: Faculty approved, awaiting PA budget approval<br />- BUDGET_APPROVED: PA approved budget, awaiting DOSA final approval<br />- CONFIRMED: Final approval, fully confirmed<br />- REJECTED: Terminal rejection state<br />- REVISION_REQUIRED: Sent back to EB for revisions |
| toStatus        | [Status](#schemastatus)       | false    | none         |       | Workflow states:<br />- DRAFT: Initial state, being prepared<br />- SUBMITTED: Submitted to faculty for review<br />- FACULTY_APPROVED: Faculty approved, awaiting PA budget approval<br />- BUDGET_APPROVED: PA approved budget, awaiting DOSA final approval<br />- CONFIRMED: Final approval, fully confirmed<br />- REJECTED: Terminal rejection state<br />- REVISION_REQUIRED: Sent back to EB for revisions |
| decidedByUserId | string(uuid)                  | false    | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |
| decider         | [UserBasic](#schemauserbasic) | false    | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |
| comment         | string¦null                   | false    | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |
| createdAt       | string(date-time)             | false    | none         |       | none                                                                                                                                                                                                                                                                                                                                                                                                               |

<h2 id="tocS_ObjectionReq">ObjectionReq</h2>

<a id="schemaobjectionreq"></a>
<a id="schema_ObjectionReq"></a>
<a id="tocSobjectionreq"></a>
<a id="tocsobjectionreq"></a>

```json
{
  "comment": "string"
}
```

raisedById is derived from JWT. Permission ID comes from URL path.

### Attribute

| Name    | Type   | Required | Restrictions | Title | Description          |
| ------- | ------ | -------- | ------------ | ----- | -------------------- |
| comment | string | true     | none         |       | Reason for objection |

<h2 id="tocS_ObjectionResp">ObjectionResp</h2>

<a id="schemaobjectionresp"></a>
<a id="schema_ObjectionResp"></a>
<a id="tocSobjectionresp"></a>
<a id="tocsobjectionresp"></a>

```json
{
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "permissionId": "d5850203-7a23-4b4d-8f1b-99d510b781d3",
  "raisedById": "88051082-c814-4672-80e4-f5d3dba79a58",
  "comment": "string",
  "raisedAt": "2019-08-24T14:15:22Z",
  "cededAt": "2019-08-24T14:15:22Z"
}
```

### Attribute

| Name         | Type                   | Required | Restrictions | Title | Description                               |
| ------------ | ---------------------- | -------- | ------------ | ----- | ----------------------------------------- |
| id           | string(uuid)           | false    | none         |       | none                                      |
| permissionId | string(uuid)           | false    | none         |       | none                                      |
| raisedById   | string(uuid)           | false    | none         |       | none                                      |
| comment      | string                 | false    | none         |       | none                                      |
| raisedAt     | string(date-time)      | false    | none         |       | none                                      |
| cededAt      | string(date-time)¦null | false    | none         |       | When the objection was resolved/withdrawn |

<h2 id="tocS_RoomResp">RoomResp</h2>

<a id="schemaroomresp"></a>
<a id="schema_RoomResp"></a>
<a id="tocSroomresp"></a>
<a id="tocsroomresp"></a>

```json
{
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "name": "string",
  "building": "string",
  "capacity": 0,
  "type": "string",
  "createdAt": "2019-08-24T14:15:22Z",
  "updatedAt": "2019-08-24T14:15:22Z"
}
```

### Attribute

| Name      | Type              | Required | Restrictions | Title | Description |
| --------- | ----------------- | -------- | ------------ | ----- | ----------- |
| id        | string(uuid)      | false    | none         |       | none        |
| name      | string            | false    | none         |       | none        |
| building  | string¦null       | false    | none         |       | none        |
| capacity  | integer¦null      | false    | none         |       | none        |
| type      | string¦null       | false    | none         |       | none        |
| createdAt | string(date-time) | false    | none         |       | none        |
| updatedAt | string(date-time) | false    | none         |       | none        |

<h2 id="tocS_RoomBookingReq">RoomBookingReq</h2>

<a id="schemaroombookingreq"></a>
<a id="schema_RoomBookingReq"></a>
<a id="tocSroombookingreq"></a>
<a id="tocsroombookingreq"></a>

```json
{
  "roomId": "c3631f02-ff67-42b8-8775-18c47f52a678",
  "permissionId": "d5850203-7a23-4b4d-8f1b-99d510b781d3",
  "dateFrom": "2019-08-24",
  "dateTo": "2019-08-24",
  "timeFrom": "14:15:22Z",
  "timeTo": "14:15:22Z"
}
```

Room booking must be linked to an existing permission

### Attribute

| Name         | Type              | Required | Restrictions | Title | Description                                       |
| ------------ | ----------------- | -------- | ------------ | ----- | ------------------------------------------------- |
| roomId       | string(uuid)      | true     | none         |       | none                                              |
| permissionId | string(uuid)      | true     | none         |       | Must be a valid permission ID (unique constraint) |
| dateFrom     | string(date)      | true     | none         |       | none                                              |
| dateTo       | string(date)      | true     | none         |       | none                                              |
| timeFrom     | string(time)¦null | false    | none         |       | none                                              |
| timeTo       | string(time)¦null | false    | none         |       | none                                              |

<h2 id="tocS_RoomBookingResp">RoomBookingResp</h2>

<a id="schemaroombookingresp"></a>
<a id="schema_RoomBookingResp"></a>
<a id="tocSroombookingresp"></a>
<a id="tocsroombookingresp"></a>

```json
{
  "roomId": "c3631f02-ff67-42b8-8775-18c47f52a678",
  "permissionId": "d5850203-7a23-4b4d-8f1b-99d510b781d3",
  "dateFrom": "2019-08-24",
  "dateTo": "2019-08-24",
  "timeFrom": "14:15:22Z",
  "timeTo": "14:15:22Z",
  "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
  "room": {
    "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
    "name": "string",
    "building": "string",
    "capacity": 0,
    "type": "string",
    "createdAt": "2019-08-24T14:15:22Z",
    "updatedAt": "2019-08-24T14:15:22Z"
  },
  "status": "PENDING",
  "createdAt": "2019-08-24T14:15:22Z",
  "updatedAt": "2019-08-24T14:15:22Z"
}
```

### Attribute

allOf

| Name        | Type                                    | Required | Restrictions | Title | Description                                           |
| ----------- | --------------------------------------- | -------- | ------------ | ----- | ----------------------------------------------------- |
| _anonymous_ | [RoomBookingReq](#schemaroombookingreq) | false    | none         |       | Room booking must be linked to an existing permission |

and

| Name        | Type                                  | Required | Restrictions | Title | Description |
| ----------- | ------------------------------------- | -------- | ------------ | ----- | ----------- |
| _anonymous_ | object                                | false    | none         |       | none        |
| » id        | string(uuid)                          | false    | none         |       | none        |
| » room      | [RoomResp](#schemaroomresp)           | false    | none         |       | none        |
| » status    | [BookingStatus](#schemabookingstatus) | false    | none         |       | none        |
| » createdAt | string(date-time)                     | false    | none         |       | none        |
| » updatedAt | string(date-time)                     | false    | none         |       | none        |

<h2 id="tocS_PaginationMeta">PaginationMeta</h2>

<a id="schemapaginationmeta"></a>
<a id="schema_PaginationMeta"></a>
<a id="tocSpaginationmeta"></a>
<a id="tocspaginationmeta"></a>

```json
{
  "page": 0,
  "limit": 0,
  "total": 0
}
```

### Attribute

| Name  | Type    | Required | Restrictions | Title | Description |
| ----- | ------- | -------- | ------------ | ----- | ----------- |
| page  | integer | false    | none         |       | none        |
| limit | integer | false    | none         |       | none        |
| total | integer | false    | none         |       | none        |

<h2 id="tocS_PagedEventResp">PagedEventResp</h2>

<a id="schemapagedeventresp"></a>
<a id="schema_PagedEventResp"></a>
<a id="tocSpagedeventresp"></a>
<a id="tocspagedeventresp"></a>

```json
{
  "data": [
    {
      "name": "RoboWars 2026",
      "tags": ["technical", "robotics", "workshop", "featured"],
      "targetYears": [1, 2, 3, 4],
      "venue": "Main Auditorium",
      "dateFrom": "2026-03-15",
      "dateTo": "2026-03-16",
      "timeFrom": "09:00",
      "timeTo": "18:00",
      "tentativeBudget": 50000,
      "purpose": "Annual inter-college robotics competition with workshops and guest lectures",
      "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
      "societyId": "c64fbaf3-935b-41f4-a85c-015928164d8a",
      "status": "DRAFT",
      "createdByUserId": "4d2aef9a-17b0-44e6-902e-616812033620",
      "createdAt": "2019-08-24T14:15:22Z",
      "updatedAt": "2019-08-24T14:15:22Z"
    }
  ],
  "meta": {
    "page": 0,
    "limit": 0,
    "total": 0
  }
}
```

### Attribute

| Name | Type                                    | Required | Restrictions | Title | Description |
| ---- | --------------------------------------- | -------- | ------------ | ----- | ----------- |
| data | [[EventResp](#schemaeventresp)]         | false    | none         |       | none        |
| meta | [PaginationMeta](#schemapaginationmeta) | false    | none         |       | none        |

<h2 id="tocS_PagedPermissionResp">PagedPermissionResp</h2>

<a id="schemapagedpermissionresp"></a>
<a id="schema_PagedPermissionResp"></a>
<a id="tocSpagedpermissionresp"></a>
<a id="tocspagedpermissionresp"></a>

```json
{
  "data": [
    {
      "eventId": "d6703cc8-9e79-415d-ac03-a4dc7f6ab43c",
      "type": "DESK",
      "venue": "string",
      "dateFrom": "2019-08-24",
      "dateTo": "2019-08-24",
      "timeFrom": "14:15:22Z",
      "timeTo": "14:15:22Z",
      "documentUrl": "http://example.com",
      "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
      "societyId": "c64fbaf3-935b-41f4-a85c-015928164d8a",
      "status": "DRAFT",
      "createdByUserId": "4d2aef9a-17b0-44e6-902e-616812033620",
      "lastModifiedByUserId": "f76a0bf2-8bc5-420d-b42c-d9b836608867",
      "createdAt": "2019-08-24T14:15:22Z",
      "updatedAt": "2019-08-24T14:15:22Z"
    }
  ],
  "meta": {
    "page": 0,
    "limit": 0,
    "total": 0
  }
}
```

### Attribute

| Name | Type                                      | Required | Restrictions | Title | Description |
| ---- | ----------------------------------------- | -------- | ------------ | ----- | ----------- |
| data | [[PermissionResp](#schemapermissionresp)] | false    | none         |       | none        |
| meta | [PaginationMeta](#schemapaginationmeta)   | false    | none         |       | none        |

<h2 id="tocS_PagedRoomResp">PagedRoomResp</h2>

<a id="schemapagedroomresp"></a>
<a id="schema_PagedRoomResp"></a>
<a id="tocSpagedroomresp"></a>
<a id="tocspagedroomresp"></a>

```json
{
  "data": [
    {
      "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
      "name": "string",
      "building": "string",
      "capacity": 0,
      "type": "string",
      "createdAt": "2019-08-24T14:15:22Z",
      "updatedAt": "2019-08-24T14:15:22Z"
    }
  ],
  "meta": {
    "page": 0,
    "limit": 0,
    "total": 0
  }
}
```

### Attribute

| Name | Type                                    | Required | Restrictions | Title | Description |
| ---- | --------------------------------------- | -------- | ------------ | ----- | ----------- |
| data | [[RoomResp](#schemaroomresp)]           | false    | none         |       | none        |
| meta | [PaginationMeta](#schemapaginationmeta) | false    | none         |       | none        |

<h2 id="tocS_PagedRoomBookingResp">PagedRoomBookingResp</h2>

<a id="schemapagedroombookingresp"></a>
<a id="schema_PagedRoomBookingResp"></a>
<a id="tocSpagedroombookingresp"></a>
<a id="tocspagedroombookingresp"></a>

```json
{
  "data": [
    {
      "roomId": "c3631f02-ff67-42b8-8775-18c47f52a678",
      "permissionId": "d5850203-7a23-4b4d-8f1b-99d510b781d3",
      "dateFrom": "2019-08-24",
      "dateTo": "2019-08-24",
      "timeFrom": "14:15:22Z",
      "timeTo": "14:15:22Z",
      "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
      "room": {
        "id": "497f6eca-6276-4993-bfeb-53cbbbba6f08",
        "name": "string",
        "building": "string",
        "capacity": 0,
        "type": "string",
        "createdAt": "2019-08-24T14:15:22Z",
        "updatedAt": "2019-08-24T14:15:22Z"
      },
      "status": "PENDING",
      "createdAt": "2019-08-24T14:15:22Z",
      "updatedAt": "2019-08-24T14:15:22Z"
    }
  ],
  "meta": {
    "page": 0,
    "limit": 0,
    "total": 0
  }
}
```

### Attribute

| Name | Type                                        | Required | Restrictions | Title | Description |
| ---- | ------------------------------------------- | -------- | ------------ | ----- | ----------- |
| data | [[RoomBookingResp](#schemaroombookingresp)] | false    | none         |       | none        |
| meta | [PaginationMeta](#schemapaginationmeta)     | false    | none         |       | none        |

<h2 id="tocS_Unauthorized">Unauthorized</h2>

<a id="schemaunauthorized"></a>
<a id="schema_Unauthorized"></a>
<a id="tocSunauthorized"></a>
<a id="tocsunauthorized"></a>

```json
{
  "code": "string",
  "message": "string"
}
```

### Attribute

_None_

<h2 id="tocS_Forbidden">Forbidden</h2>

<a id="schemaforbidden"></a>
<a id="schema_Forbidden"></a>
<a id="tocSforbidden"></a>
<a id="tocsforbidden"></a>

```json
{
  "code": "string",
  "message": "string"
}
```

### Attribute

_None_

<h2 id="tocS_NotFound">NotFound</h2>

<a id="schemanotfound"></a>
<a id="schema_NotFound"></a>
<a id="tocSnotfound"></a>
<a id="tocsnotfound"></a>

```json
{
  "code": "string",
  "message": "string"
}
```

### Attribute

_None_

<h2 id="tocS_BadRequest">BadRequest</h2>

<a id="schemabadrequest"></a>
<a id="schema_BadRequest"></a>
<a id="tocSbadrequest"></a>
<a id="tocsbadrequest"></a>

```json
{
  "code": "string",
  "message": "string"
}
```

### Attribute

_None_
