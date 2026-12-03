# Get permission details

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /permissions/{id}:
    get:
      summary: Get permission details
      deprecated: false
      description: ''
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
      responses:
        '200':
          description: Permission details retrieved
          content:
            application/json:
              schema:
                allOf:
                  - $ref: '#/components/schemas/PermissionResp'
                  - type: object
                    properties:
                      society:
                        $ref: '#/components/schemas/SocietyBasic'
                      creator: &ref_0
                        $ref: '#/components/schemas/UserBasic'
                      modifier: *ref_0
                      event:
                        allOf:
                          - $ref: '#/components/schemas/EventBasic'
                        type: 'null'
                      objections:
                        type: array
                        items:
                          $ref: '#/components/schemas/ObjectionResp'
                      approvalSteps:
                        type: array
                        items:
                          $ref: '#/components/schemas/ApprovalStepResp'
                      roomBooking:
                        allOf:
                          - $ref: '#/components/schemas/RoomBookingResp'
                        type: 'null'
                    x-apidog-orders:
                      - society
                      - creator
                      - modifier
                      - event
                      - objections
                      - approvalSteps
                      - roomBooking
                    x-apidog-ignore-properties: []
          headers: {}
          x-apidog-name: OK
        '404':
          description: Not Found
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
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
      x-run-in-apidog: https://app.apidog.com/web/project/1167331/apis/api-26200616-run
components:
  schemas:
    RoomBookingResp:
      allOf:
        - $ref: '#/components/schemas/RoomBookingReq'
        - type: object
          properties:
            id:
              type: string
              format: uuid
            room:
              $ref: '#/components/schemas/RoomResp'
            status:
              $ref: '#/components/schemas/BookingStatus'
            createdAt:
              type: string
              format: date-time
            updatedAt:
              type: string
              format: date-time
          x-apidog-orders:
            - id
            - room
            - status
            - createdAt
            - updatedAt
          x-apidog-ignore-properties: []
      x-apidog-folder: ''
    BookingStatus:
      type: string
      enum:
        - PENDING
        - CONFIRMED
        - CANCELLED
      x-apidog-folder: ''
    RoomResp:
      type: object
      properties:
        id:
          type: string
          format: uuid
        name:
          type: string
        building:
          type: string
          nullable: true
        capacity:
          type: integer
          nullable: true
        type:
          type: string
          nullable: true
        createdAt:
          type: string
          format: date-time
        updatedAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - name
        - building
        - capacity
        - type
        - createdAt
        - updatedAt
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    RoomBookingReq:
      type: object
      required:
        - roomId
        - permissionId
        - dateFrom
        - dateTo
      description: Room booking must be linked to an existing permission
      properties:
        roomId:
          type: string
          format: uuid
        permissionId:
          type: string
          format: uuid
          description: Must be a valid permission ID (unique constraint)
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
      x-apidog-orders:
        - roomId
        - permissionId
        - dateFrom
        - dateTo
        - timeFrom
        - timeTo
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    ApprovalStepResp:
      type: object
      properties:
        id:
          type: string
          format: uuid
        permissionId:
          type: string
          format: uuid
        fromStatus: &ref_1
          $ref: '#/components/schemas/Status'
        toStatus: *ref_1
        decidedByUserId:
          type: string
          format: uuid
        decider: *ref_0
        comment:
          type: string
          nullable: true
        createdAt:
          type: string
          format: date-time
      x-apidog-orders:
        - id
        - permissionId
        - fromStatus
        - toStatus
        - decidedByUserId
        - decider
        - comment
        - createdAt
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
    ObjectionResp:
      type: object
      properties:
        id:
          type: string
          format: uuid
        permissionId:
          type: string
          format: uuid
        raisedById:
          type: string
          format: uuid
        comment:
          type: string
        raisedAt:
          type: string
          format: date-time
        cededAt:
          type: string
          format: date-time
          description: When the objection was resolved/withdrawn
          nullable: true
      x-apidog-orders:
        - id
        - permissionId
        - raisedById
        - comment
        - raisedAt
        - cededAt
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    EventBasic:
      type: object
      properties:
        id:
          type: string
          format: uuid
        name:
          type: string
        tags:
          type: array
          items:
            type: string
          description: Tags associated with the event
          examples:
            - - technical
              - robotics
              - competition
        status: *ref_1
      x-apidog-orders:
        - id
        - name
        - tags
        - status
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    UserBasic:
      type: object
      properties:
        id:
          type: string
          format: uuid
        name:
          type: string
        email:
          type: string
        role:
          $ref: '#/components/schemas/Role'
      x-apidog-orders:
        - id
        - name
        - email
        - role
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    Role:
      type: string
      enum:
        - ADMIN
        - DOSA
        - PA
        - SOCIETY_FACULTY
        - SOCIETY_EB
      description: |
        - ADMIN: System administrator
        - DOSA: Dean of Student Affairs
        - PA: Program Administrator (handles budget approvals)
        - SOCIETY_FACULTY: Faculty advisor for a society
        - SOCIETY_EB: Society Executive Board member
      x-apidog-folder: ''
    SocietyBasic:
      type: object
      properties:
        id:
          type: string
          format: uuid
        name:
          type: string
        abbreviation:
          type: string
      x-apidog-orders:
        - id
        - name
        - abbreviation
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
            status: *ref_1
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
