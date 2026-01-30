# Tripo Cabs - Slot Booking System

A simple API for managing cab slot bookings with capacity control and lock mechanisms to prevent overbooking.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file in the root directory:
```env
PORT=9000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=slot_booking_system
NODE_ENV=development
```

3. Make sure MySQL is running and create the database:
```sql
CREATE DATABASE slot_booking_system;
```

4. The database schema will be created automatically when you start the server.

5. Run the server:
```bash
npm run dev
```

The API will be available at `http://localhost:9000/slots/api/v1`

## API Endpoints

- `GET /slots/api/v1/slots-available?date=YYYY-MM-DD` - Get available slots for a date
- `POST /slots/api/v1/bookings` - Create a new booking
- `POST /slots/api/v1/bookings/:token/confirm` - Confirm a pending booking
- `POST /slots/api/v1/bookings/:token/cancel` - Cancel a booking
- `POST /slots/api/v1/bookings/:token/reschedule` - Reschedule a booking
- `GET /slots/api/v1/bookings/user/:userId` - Get all bookings for a user

## Features

- Slot capacity management
- Booking locks to prevent concurrent overbooking
- Automatic cleanup of expired locks and bookings
- Token-based booking system
