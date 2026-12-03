# List room bookings

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /room-bookings:
    get:
      summary: List room bookings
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
        - name: roomId
          in: query
          description: ''
          required: false
          schema:
            type: string
            format: uuid
        - name: status
          in: query
          description: ''
          required: false
          schema: &ref_0
            $ref: '#/components/schemas/BookingStatus'
        - name: dateFrom
          in: query
          description: ''
          required: false
          schema:
            type: string
            format: date
        - name: dateTo
          in: query
          description: ''
          required: false
          schema:
            type: string
            format: date
      responses:
        '200':
          description: Paginated booking list
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PagedRoomBookingResp'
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
      x-run-in-apidog: https://app.apidog.com/web/project/1167331/apis/api-26200623-run
components:
  schemas:
    BookingStatus:
      type: string
      enum:
        - PENDING
        - CONFIRMED
        - CANCELLED
      x-apidog-folder: ''
    PagedRoomBookingResp:
      type: object
      properties:
        data:
          type: array
          items:
            $ref: '#/components/schemas/RoomBookingResp'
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
            status: *ref_0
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
