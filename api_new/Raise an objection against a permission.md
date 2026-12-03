# Raise an objection against a permission

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /permissions/{id}/objections:
    post:
      summary: Raise an objection against a permission
      deprecated: false
      description: raisedById is derived from JWT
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
              $ref: '#/components/schemas/ObjectionReq'
      responses:
        '201':
          description: Objection created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ObjectionResp'
          headers: {}
          x-apidog-name: Created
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
      x-run-in-apidog: https://app.apidog.com/web/project/1167331/apis/api-26200619-run
components:
  schemas:
    ObjectionReq:
      type: object
      required:
        - comment
      description: raisedById is derived from JWT. Permission ID comes from URL path.
      properties:
        comment:
          type: string
          description: Reason for objection
      x-apidog-orders:
        - comment
      x-apidog-ignore-properties: []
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
