# List permissions (paginated)

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /permissions:
    get:
      summary: List permissions (paginated)
      deprecated: false
      description: ''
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
        - name: type
          in: query
          description: ''
          required: false
          schema: &ref_1
            $ref: '#/components/schemas/PermissionType'
        - name: societyId
          in: query
          description: Filter by society (admins only)
          required: false
          schema:
            type: string
            format: uuid
      responses:
        '200':
          description: Paginated permission list
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PagedPermissionResp'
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
      x-run-in-apidog: https://app.apidog.com/web/project/1167331/apis/api-26200614-run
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
    PermissionType:
      type: string
      enum:
        - DESK
        - LATE
        - GENERAL
      x-apidog-folder: ''
    PagedPermissionResp:
      type: object
      properties:
        data:
          type: array
          items:
            $ref: '#/components/schemas/PermissionResp'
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
    PermissionResp:
      allOf:
        - $ref: '#/components/schemas/PermissionReq'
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
            status: *ref_0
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
        type: *ref_1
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
