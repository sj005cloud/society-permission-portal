# Create room booking (linked to a permission)

## OpenAPI Specification

```yaml
openapi: 3.0.1
info:
  title: ''
  description: ''
  version: 1.0.0
paths:
  /room-bookings:
    post:
      summary: Create room booking (linked to a permission)
      deprecated: false
      description: >-
        Creates a booking linked to a permission. The permission must exist
        first.
      tags: []
      parameters: []
      requestBody:
        content:
          application/json:
            schema: &ref_0
              $ref: '#/components/schemas/RoomBookingReq'
      responses:
        '201':
          description: Booking created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/RoomBookingResp'
          headers: {}
          x-apidog-name: Created
        '409':
          description: >-
            Room already booked for this time slot or permission already has a
            booking
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
          headers: {}
          x-apidog-name: Conflict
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
      x-run-in-apidog: https://app.apidog.com/web/project/1167331/apis/api-26200624-run
components:
  schemas:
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
    RoomBookingResp:
      allOf:
        - *ref_0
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
