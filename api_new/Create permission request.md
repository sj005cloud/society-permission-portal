# Create permission request

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /permissions:
    post:
      summary: Create permission request
      deprecated: false
      description: >-
        Creates a permission for the authenticated user's society. societyId,
        createdByUserId, and lastModifiedByUserId are derived from JWT.
      tags: []
      parameters: []
      requestBody:
        content:
          application/json:
            schema: &ref_0
              $ref: '#/components/schemas/PermissionReq'
      responses:
        '201':
          description: Permission created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PermissionResp'
          headers: {}
          x-apidog-name: Created
        '403':
          description: User does not belong to a society
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
          headers: {}
          x-apidog-name: Forbidden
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
      x-run-in-apidog: https://app.apidog.com/web/project/1167331/apis/api-26200615-run
components:
  schemas:
    PermissionReq:
      type: object
      required:
        - type
        - dateFrom
        - dateTo
      description: >-
        Frontend does NOT send societyId, createdByUserId, or
        lastModifiedByUserId - these are derived from JWT
      properties:
        eventId:
          type: string
          format: uuid
          description: Optional link to an event
          nullable: true
        type:
          $ref: '#/components/schemas/PermissionType'
        venue:
          type: string
          nullable: true
        dateFrom:
          type: string
          format: date
        dateTo:
          type: string
          format: date
        timeFrom:
          type: string
          format: time
          nullable: true
        timeTo:
          type: string
          format: time
          nullable: true
        documentUrl:
          type: string
          format: uri
          nullable: true
      x-apidog-orders:
        - eventId
        - type
        - venue
        - dateFrom
        - dateTo
        - timeFrom
        - timeTo
        - documentUrl
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    PermissionType:
      type: string
      enum:
        - DESK
        - LATE
        - GENERAL
      x-apidog-folder: ''
    PermissionResp:
      allOf:
        - *ref_0
        - type: object
          required:
            - id
            - societyId
            - status
            - createdByUserId
            - lastModifiedByUserId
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
            lastModifiedByUserId:
              type: string
              format: uuid
              description: Backend sets this from JWT on create/update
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
            - lastModifiedByUserId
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
