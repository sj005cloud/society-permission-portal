# List events (paginated)

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /events:
    get:
      summary: List events (paginated)
      deprecated: false
      description: |
        Accessible to:
        - SOCIETY_EB and SOCIETY_FACULTY: only events of their own society
        - DOSA and ADMIN: all events, with optional societyId filter
      tags: []
      parameters:
        - name: page
          in: query
          description: ''
          required: false
          schema:
            type: integer
            default: 1
        - name: limit
          in: query
          description: ''
          required: false
          schema:
            type: integer
            default: 20
        - name: status
          in: query
          description: ''
          required: false
          schema: &ref_0
            $ref: '#/components/schemas/Status'
        - name: societyId
          in: query
          description: Filter by society (only effective for DOSA/ADMIN)
          required: false
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: Paginated event list
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PagedEventResp'
          headers: {}
          x-apidog-name: OK
      security:
        - bearerAuth: []
          x-apidog:
            schemeGroups:
              - id: LZPmqvQBlUMEzP3ZloBSE
                schemeIds:
                  - bearerAuth
            required: true
            use:
              id: LZPmqvQBlUMEzP3ZloBSE
            scopes:
              LZPmqvQBlUMEzP3ZloBSE:
                bearerAuth: []
      x-apidog-folder: ''
      x-apidog-status: released
      x-run-in-apidog: https://app.apidog.com/web/project/1167331/apis/api-26200609-run
components:
  schemas:
    Status:
      type: string
      enum:
        - DRAFT
        - SUBMITTED
        - FACULTY_APPROVED
        - BUDGET_APPROVED
        - CONFIRMED
        - REJECTED
        - REVISION_REQUIRED
      description: |
        Workflow states:
        - DRAFT: Initial state, being prepared
        - SUBMITTED: Submitted to faculty for review
        - FACULTY_APPROVED: Faculty approved, awaiting PA budget approval
        - BUDGET_APPROVED: PA approved budget, awaiting DOSA final approval
        - CONFIRMED: Final approval, fully confirmed
        - REJECTED: Terminal rejection state
        - REVISION_REQUIRED: Sent back to EB for revisions
      x-apidog-folder: ''
    PagedEventResp:
      type: object
      properties:
        data:
          type: array
          items:
            $ref: '#/components/schemas/EventResp'
        meta:
          $ref: '#/components/schemas/PaginationMeta'
      x-apidog-orders:
        - data
        - meta
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    PaginationMeta:
      type: object
      properties:
        page:
          type: integer
        limit:
          type: integer
        total:
          type: integer
      x-apidog-orders:
        - page
        - limit
        - total
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    EventResp:
      allOf:
        - $ref: '#/components/schemas/EventReq'
        - type: object
          required:
            - id
            - societyId
            - status
            - createdByUserId
            - createdAt
            - updatedAt
          properties:
            id:
              type: string
              format: uuid
            societyId:
              type: string
              format: uuid
              description: Backend sets this from JWT
            status: *ref_0
            createdByUserId:
              type: string
              format: uuid
              description: Backend sets this from JWT
            createdAt:
              type: string
              format: date-time
            updatedAt:
              type: string
              format: date-time
          x-apidog-orders:
            - id
            - societyId
            - status
            - createdByUserId
            - createdAt
            - updatedAt
          x-apidog-ignore-properties: []
      x-apidog-folder: ''
    EventReq:
      type: object
      required:
        - name
        - targetYears
        - dateFrom
        - dateTo
      description: >-
        Frontend does NOT send societyId or createdByUserId - these are derived
        from JWT
      properties:
        name:
          type: string
          examples:
            - RoboWars 2026
        tags:
          type: array
          items:
            type: string
          description: >
            Flexible tags for categorization, search, and filtering.

            Suggested common tags: technical, cultural, sports, social,
            workshop, guest-lecture, competition, hackathon, fest, featured,
            inter-college, intra-college, fundraiser
          examples:
            - - technical
              - robotics
              - workshop
              - featured
        targetYears:
          type: array
          items:
            type: integer
            minimum: 1
            maximum: 5
          description: Target academic years for the event (e.g., [1, 2, 3, 4])
          examples:
            - - 1
              - 2
              - 3
              - 4
        venue:
          type: string
          examples:
            - Main Auditorium
          nullable: true
        dateFrom:
          type: string
          format: date
          examples:
            - '2026-03-15'
        dateTo:
          type: string
          format: date
          examples:
            - '2026-03-16'
        timeFrom:
          type: string
          format: time
          examples:
            - '09:00'
          nullable: true
        timeTo:
          type: string
          format: time
          examples:
            - '18:00'
          nullable: true
        tentativeBudget:
          type: number
          format: double
          description: Estimated budget for PA approval
          examples:
            - 50000
          nullable: true
        purpose:
          type: string
          examples:
            - >-
              Annual inter-college robotics competition with workshops and guest
              lectures
          nullable: true
      x-apidog-orders:
        - name
        - tags
        - targetYears
        - venue
        - dateFrom
        - dateTo
        - timeFrom
        - timeTo
        - tentativeBudget
        - purpose
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
  securitySchemes:
    bearerAuth:
      type: jwt
      scheme: bearer
      bearerFormat: JWT
servers: []
security:
  - bearerAuth: []
    x-apidog:
      schemeGroups:
        - id: LZPmqvQBlUMEzP3ZloBSE
          schemeIds:
            - bearerAuth
      required: true
      use:
        id: LZPmqvQBlUMEzP3ZloBSE
      scopes:
        LZPmqvQBlUMEzP3ZloBSE:
          bearerAuth: []
```
