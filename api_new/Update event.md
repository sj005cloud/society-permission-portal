# Update event

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /events/{id}:
    patch:
      summary: Update event
      deprecated: false
      description: >-
        Only the event creator can update the event (ADMIN has full access via
        role checks)
      tags: []
      parameters:
        - name: id
          in: path
          description: ''
          required: true
          example: ''
          schema:
            type: string
            format: uuid
      requestBody:
        content:
          application/json:
            schema: &ref_1
              $ref: '#/components/schemas/EventReq'
      responses:
        '200':
          description: Event updated
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/EventResp'
          headers: {}
          x-apidog-name: OK
        '403':
          description: Forbidden - Insufficient permissions
          content:
            application/json:
              schema: &ref_0
                $ref: '#/components/schemas/Error'
          headers: {}
          x-apidog-name: Forbidden
        '404':
          description: Not Found
          content:
            application/json:
              schema: *ref_0
          headers: {}
          x-apidog-name: Not Found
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
      x-run-in-apidog: https://app.apidog.com/web/project/1167331/apis/api-26200612-run
components:
  schemas:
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
    EventResp:
      allOf:
        - *ref_1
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
            status:
              $ref: '#/components/schemas/Status'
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
    Error:
      type: object
      properties:
        code:
          type: string
        message:
          type: string
      x-apidog-orders:
        - code
        - message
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
