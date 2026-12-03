# Approve or transition permission status

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /permissions/{id}/approval:
    post:
      summary: Approve or transition permission status
      deprecated: false
      description: >-
        Creates an approval step. Only authorized roles (DOSA, PA, ADMIN,
        SOCIETY_FACULTY) can approve. decidedByUserId is derived from JWT.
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
            schema:
              $ref: '#/components/schemas/ApprovalStepReq'
      responses:
        '201':
          description: Approval step created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ApprovalStepResp'
          headers: {}
          x-apidog-name: Created
        '403':
          description: Forbidden - Insufficient permissions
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
      x-run-in-apidog: https://app.apidog.com/web/project/1167331/apis/api-26200618-run
components:
  schemas:
    ApprovalStepReq:
      type: object
      required:
        - toStatus
      description: >-
        decidedByUserId is derived from JWT. fromStatus is the current
        permission status.
      properties:
        toStatus: &ref_0
          $ref: '#/components/schemas/Status'
          description: Target status to transition to
        comment:
          type: string
          description: Optional comment explaining the decision
          nullable: true
      x-apidog-orders:
        - toStatus
        - comment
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
    ApprovalStepResp:
      type: object
      properties:
        id:
          type: string
          format: uuid
        permissionId:
          type: string
          format: uuid
        fromStatus: *ref_0
        toStatus: *ref_0
        decidedByUserId:
          type: string
          format: uuid
        decider:
          $ref: '#/components/schemas/UserBasic'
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
