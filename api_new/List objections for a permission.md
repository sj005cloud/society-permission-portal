# List objections for a permission

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /permissions/{id}/objections:
    get:
      summary: List objections for a permission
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
          description: Objection list
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/ObjectionResp'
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
      x-run-in-apidog: https://app.apidog.com/web/project/1167331/apis/api-26200620-run
components:
  schemas:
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
