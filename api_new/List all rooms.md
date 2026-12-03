# List all rooms

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /rooms:
    get:
      summary: List all rooms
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
        - name: building
          in: query
          description: ''
          required: false
          schema:
            type: string
        - name: type
          in: query
          description: ''
          required: false
          schema:
            type: string
      responses:
        '200':
          description: Paginated room list
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PagedRoomResp'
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
      x-run-in-apidog: https://app.apidog.com/web/project/1167331/apis/api-26200622-run
components:
  schemas:
    PagedRoomResp:
      type: object
      properties:
        data:
          type: array
          items:
            $ref: '#/components/schemas/RoomResp'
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
