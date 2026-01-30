# Tripo Cabs - Slot Booking System

## Project Overview

**Tripo Cabs** is a robust, production-ready slot booking API system designed for managing cab/taxi bookings with advanced concurrency control and capacity management. The system ensures that multiple users can book slots simultaneously without overbooking, maintaining data integrity and providing a seamless booking experience.

---

## What Problem Does It Solve?

In a real-world booking system, the biggest challenge is **preventing double-booking** when multiple users try to book the same slot simultaneously. Traditional approaches often fail under high concurrency, leading to:
- Overbooking (more bookings than available capacity)
- Race conditions
- Data inconsistency
- Poor user experience

**Tripo Cabs solves this** by implementing a sophisticated locking mechanism combined with database transactions to ensure atomic operations and prevent conflicts.

---

## Key Features & Technical Highlights

### 1. **Concurrency Control with Booking Locks**
- Implements a **distributed locking mechanism** using database-level locks
- Prevents multiple users from booking the same slot simultaneously
- Uses unique constraints and row-level locking (`FOR UPDATE`) to ensure atomicity
- Automatically releases locks after booking confirmation or expiration

### 2. **Transaction Management**
- All critical operations wrapped in **database transactions**
- Ensures ACID properties (Atomicity, Consistency, Isolation, Durability)
- If any step fails, entire operation rolls back automatically
- Prevents partial bookings and data corruption

### 3. **Capacity Management**
- Real-time tracking of available slots
- Automatic capacity decrement on booking creation
- Capacity restoration on cancellation or expiration
- Prevents overbooking at the database level

### 4. **Token-Based Booking System**
- Secure token generation using cryptographic random bytes
- 15-minute expiration window for pending bookings
- Token-based operations (confirm, cancel, reschedule) for security
- No need to expose internal booking IDs

### 5. **Automatic Cleanup System**
- Background job scheduler runs every minute
- Automatically expires pending bookings after 15 minutes
- Cleans up expired locks to free resources
- Ensures system stays clean and performant

### 6. **Rescheduling Capability**
- Users can reschedule confirmed bookings
- Automatically handles capacity transfer between slots
- Maintains data consistency during slot changes

---

## Technical Architecture

### **Tech Stack**
- **Backend**: Node.js with Express.js
- **Database**: MySQL with InnoDB engine
- **Architecture**: RESTful API with layered architecture

### **Project Structure**
```
src/
├── controllers/     # Request handlers
├── services/        # Business logic layer
├── routes/          # API route definitions
├── middlewares/     # Validation & error handling
├── database/        # Schema definitions
├── config/          # Database configuration
├── jobs/            # Background tasks
└── utils/           # Helper functions
```

### **Design Patterns Used**
- **Service Layer Pattern**: Separation of concerns between controllers and business logic
- **Transaction Pattern**: Ensures data consistency
- **Lock Pattern**: Prevents race conditions
- **Repository Pattern**: Database abstraction
- **Middleware Pattern**: Request validation and error handling

---

## How It Works (Booking Flow)

1. **User requests available slots** → System checks capacity and returns available slots
2. **User creates booking** → System:
   - Locks the slot row (`FOR UPDATE`)
   - Validates availability
   - Acquires booking lock (prevents concurrent access)
   - Decrements slot capacity
   - Creates booking record with token
   - All within a single transaction
3. **User confirms booking** → System:
   - Validates token and ownership
   - Updates status to 'confirmed'
   - Releases booking lock
4. **Automatic cleanup** → Background job expires old pending bookings and releases locks

---



## API Endpoints

- `GET /slots/api/v1/slots-available?date=YYYY-MM-DD` - Get available slots
- `POST /slots/api/v1/bookings` - Create a new booking
- `POST /slots/api/v1/bookings/:token/confirm` - Confirm booking
- `POST /slots/api/v1/bookings/:token/cancel` - Cancel booking
- `POST /slots/api/v1/bookings/:token/reschedule` - Reschedule booking
- `GET /slots/api/v1/bookings/user/:userId` - Get user's bookings

---

## Key Technical Challenges Solved

1. **Race Condition Prevention**: Using database locks and transactions
2. **Concurrent Booking Prevention**: Booking lock mechanism with unique constraints
3. **Capacity Management**: Real-time tracking with atomic updates
4. **Data Consistency**: Transaction-based operations ensure all-or-nothing
5. **Resource Cleanup**: Automated background jobs prevent memory/resource leaks

---

## What I Learned/Built

- Implemented complex concurrency control mechanisms
- Designed scalable database schema with proper relationships
- Built robust error handling and validation systems
- Created automated background job schedulers
- Applied database transaction patterns for data integrity
- Developed RESTful API following best practices

---


## Summary

**Tripo Cabs** demonstrates my ability to build **production-ready backend systems** that handle real-world challenges like concurrency, data consistency, and scalability. The project showcases strong understanding of:
- Database design and optimization
- Transaction management
- Concurrency control patterns
- RESTful API design
- Clean code architecture

