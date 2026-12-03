# Exchange email/password for JWT

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /auth/login:
    post:
      summary: Exchange email/password for JWT
      deprecated: false
      description: ''
      tags: []
      parameters: []
      requestBody:
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/LoginReq'
      responses:
        '200':
          description: JWT issued
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/LoginResp'
          headers: {}
          x-apidog-name: OK
        '401':
          description: Unauthorized - Invalid or missing JWT token
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
          headers: {}
          x-apidog-name: Unauthorized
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
      x-run-in-apidog: https://app.apidog.com/web/project/1167331/apis/api-26200608-run
components:
  schemas:
    LoginReq:
      type: object
      required:
        - email
        - password
      properties:
        email:
          type: string
          format: email
        password:
          type: string
      x-apidog-orders:
        - email
        - password
      x-apidog-ignore-properties: []
      x-apidog-folder: ''
    LoginResp:
      type: object
      properties:
        token:
          type: string
          description: JWT token containing userId, email, role, societyId
        userId:
          type: string
          format: uuid
        email:
          type: string
        role:
          $ref: '#/components/schemas/Role'
        societyId:
          type: string
          format: uuid
          description: Present only for society members
          nullable: true
      x-apidog-orders:
        - token
        - userId
        - email
        - role
        - societyId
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
