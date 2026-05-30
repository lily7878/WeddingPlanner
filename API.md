# EverAfter API Documentation

Base URL:

```txt
http://localhost:5000
```

The API is implemented with Express and stores data in `server/data/db.json`.

## Health

```txt
GET /
```

Returns API metadata and the main endpoint list.

## Events

```txt
GET    /api/Events
GET    /api/Events/:eventId
POST   /api/Events
POST   /api/Events/:eventId
DELETE /api/Events/:eventId
```

Create/update event body fields:

```json
{
  "name": "Ana & Vlad Wedding",
  "type": "Wedding",
  "date": "2026-06-20",
  "venueId": 1,
  "menuId": "traditional-simple",
  "venue": "Rosewood Gardens",
  "guestCount": 120,
  "estimatedGuests": 120,
  "totalBudget": 62000,
  "notes": "Outdoor ceremony",
  "status": "pending",
  "createdBy": "ana.planner@example.com"
}
```

## Guests

```txt
GET    /api/Events/:eventId/Guests
GET    /api/Events/:eventId/Guests/:guestId
POST   /api/Events/:eventId/Guests
POST   /api/Events/:eventId/Guests/bulk
POST   /api/Events/:eventId/Guests/sync
POST   /api/Events/:eventId/Guests/:guestId
DELETE /api/Events/:eventId/Guests/:guestId
```

Single guest body:

```json
{
  "firstName": "Elena",
  "lastName": "Popescu",
  "email": "elena@example.com",
  "phone": "+40 721 000 001",
  "age": 52,
  "gender": "female",
  "dietaryRequirements": "none",
  "group": "family",
  "status": "confirmed",
  "menuId": "traditional-premium",
  "tableId": 1,
  "plusOne": false
}
```

Bulk create body:

```json
{
  "guests": [
    {
      "firstName": "Elena",
      "lastName": "Popescu",
      "status": "confirmed"
    }
  ]
}
```

Sync body replaces the full guest list for the event:

```json
{
  "guests": [
    {
      "id": 101,
      "firstName": "Elena",
      "lastName": "Popescu",
      "status": "confirmed",
      "plusOneForGuestId": null
    }
  ]
}
```

## Venues

```txt
GET    /api/Venues
GET    /api/Venues/:venueId
POST   /api/Venues
POST   /api/Venues/:venueId
DELETE /api/Venues/:venueId
```

Venue body:

```json
{
  "name": "Rosewood Gardens",
  "type": "Garden",
  "address": "123 Blossom Lane",
  "phone": "+1 (555) 123-4567",
  "website": "www.rosewoodgardens.com",
  "minCapacity": 50,
  "maxCapacity": 200,
  "estimatedPrice": 12000,
  "image": "https://example.com/image.jpg",
  "amenities": ["Parking", "Catering Kitchen"]
}
```

## Todos

```txt
GET  /api/Events/:eventId/Todos
POST /api/Events/:eventId/Todos/sync
```

Sync body replaces the event todo list:

```json
{
  "todos": [
    {
      "id": 201,
      "text": "Confirm final guest list",
      "completed": false,
      "priority": "high",
      "category": "Guests",
      "dueDate": "2026-05-12T00:00:00.000Z"
    }
  ]
}
```

## Vendors

```txt
GET  /api/Events/:eventId/Vendors
POST /api/Events/:eventId/Vendors/sync
```

Sync body replaces the event vendor list while keeping the venue supplier:

```json
{
  "vendors": [
    {
      "id": 2,
      "name": "Golden Frame Studio",
      "category": "Photography",
      "phone": "+40 731 200 001",
      "email": "contact@goldenframe.ro",
      "totalPrice": 2600,
      "advancePaid": 900,
      "paymentStatus": "advance",
      "notes": "Two photographers"
    }
  ]
}
```

Accepted `paymentStatus` values:

```txt
none
advance
paid
```

## Budget Items

```txt
GET  /api/Events/:eventId/BudgetItems
POST /api/Events/:eventId/BudgetItems/sync
```

These endpoints handle manual budget rows. Supplier/vendor expenses are preserved separately.

Sync body:

```json
{
  "items": [
    {
      "id": 400,
      "name": "Printed invitations",
      "category": "Invitations",
      "estimated": 420,
      "actual": 420,
      "paid": true
    }
  ]
}
```

## Error Format

Errors use this shape:

```json
{
  "message": "Endpoint not found",
  "details": {}
}
```
