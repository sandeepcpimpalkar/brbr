"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = __importDefault(require("../config/database"));
const client_1 = require("@prisma/client");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)({ mergeParams: true });
// Book an appointment (Customer or Admin on behalf of Customer)
router.post('/', authMiddleware_1.authenticate, async (req, res) => {
    try {
        const shopId = req.params.shopId;
        const { serviceIds, barberId, time, homeVisit } = req.body;
        const userId = req.user.userId;
        const userRole = req.user.role;
        // Validate shop exists
        const shop = await database_1.default.shop.findUnique({ where: { id: shopId } });
        if (!shop) {
            res.status(404).json({ error: 'Shop not found' });
            return;
        }
        // Determine the customerId. If Admin is booking, they should provide a customerId in body, else it's the logged-in user
        let customerId = userId;
        if (userRole === client_1.Role.SHOP_ADMIN || userRole === client_1.Role.SUPER_ADMIN) {
            if (req.body.customerId) {
                customerId = req.body.customerId;
            }
            else {
                res.status(400).json({ error: 'customerId is required when Admin books an appointment' });
                return;
            }
        }
        const appointmentTime = new Date(time);
        // Create the appointment and link services
        const appointment = await database_1.default.appointment.create({
            data: {
                shopId,
                customerId,
                barberId: barberId || null,
                time: appointmentTime,
                homeVisit: homeVisit || false,
                status: client_1.AppointmentStatus.BOOKED,
                services: {
                    create: serviceIds.map((serviceId) => ({
                        serviceId
                    }))
                }
            },
            include: {
                services: {
                    include: { service: true }
                }
            }
        });
        res.status(201).json({ message: 'Appointment booked successfully', appointment });
    }
    catch (error) {
        console.error('Book appointment error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// View shop queue (Waitlist / Today's Appointments)
router.get('/queue', async (req, res) => {
    try {
        const shopId = req.params.shopId;
        // Get today's start and end date
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const queue = await database_1.default.appointment.findMany({
            where: {
                shopId,
                time: {
                    gte: today,
                    lt: tomorrow
                },
                status: {
                    in: [client_1.AppointmentStatus.BOOKED, client_1.AppointmentStatus.WAITING, client_1.AppointmentStatus.IN_PROGRESS]
                }
            },
            orderBy: {
                time: 'asc'
            },
            include: {
                customer: { select: { name: true } },
                barber: { select: { user: { select: { name: true } } } },
                services: { select: { service: { select: { name: true, duration: true } } } }
            }
        });
        // Smart Queue Timer Logic calculation could go here 
        // Example: add up durations of previous WAITING/IN_PROGRESS appointments
        res.json({ queue });
    }
    catch (error) {
        console.error('Fetch queue error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Update appointment status (Admin or Assigned Barber)
router.put('/:appointmentId/status', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.SHOP_ADMIN, client_1.Role.BARBER, client_1.Role.SUPER_ADMIN]), async (req, res) => {
    try {
        const appointmentId = req.params.appointmentId;
        const { status, seatId } = req.body;
        const userId = req.user.userId;
        const userRole = req.user.role;
        const appointment = await database_1.default.appointment.findUnique({
            where: { id: appointmentId },
            include: { shop: true, barber: true }
        });
        if (!appointment) {
            res.status(404).json({ error: 'Appointment not found' });
            return;
        }
        // Access check
        if (userRole === client_1.Role.SHOP_ADMIN && appointment.shop.ownerId !== userId) {
            res.status(403).json({ error: 'Unauthorized: Not the shop owner' });
            return;
        }
        if (userRole === client_1.Role.BARBER && appointment.barber?.userId !== userId) {
            res.status(403).json({ error: 'Unauthorized: You are not assigned to this appointment' });
            return;
        }
        const validStatuses = Object.values(client_1.AppointmentStatus);
        if (!validStatuses.includes(status)) {
            res.status(400).json({ error: 'Invalid status' });
            return;
        }
        const updateData = { status };
        if (seatId && (status === client_1.AppointmentStatus.IN_PROGRESS)) {
            updateData.seatId = seatId;
        }
        const updated = await database_1.default.appointment.update({
            where: { id: appointmentId },
            data: updateData
        });
        res.json({ message: 'Status updated', updated });
    }
    catch (error) {
        console.error('Update appointment status error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
//# sourceMappingURL=appointmentRoutes.js.map