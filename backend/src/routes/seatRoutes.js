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
// Add a seat to a shop
router.post('/', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.SHOP_ADMIN, client_1.Role.SUPER_ADMIN]), async (req, res) => {
    try {
        const shopId = req.params.shopId;
        const { name, type, status } = req.body;
        const ownerId = req.user.userId;
        // Verify shop ownership
        const shop = await database_1.default.shop.findFirst({ where: { id: shopId, ownerId } });
        if (!shop) {
            res.status(404).json({ error: 'Shop not found or you are not the owner' });
            return;
        }
        const seat = await database_1.default.seat.create({
            data: {
                shopId,
                name,
                type: type || 'REGULAR',
                status: status || 'ACTIVE'
            }
        });
        res.status(201).json({ message: 'Seat added', seat });
    }
    catch (error) {
        console.error('Add seat error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// List seats in a shop
router.get('/', async (req, res) => {
    try {
        const shopId = req.params.shopId;
        const seats = await database_1.default.seat.findMany({
            where: { shopId },
            orderBy: { name: 'asc' },
            include: {
                assignedBarber: {
                    include: { user: { select: { name: true, mobile: true } } }
                }
            }
        });
        res.json({ seats });
    }
    catch (error) {
        console.error('List seats error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Edit a seat
router.put('/:seatId', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.SHOP_ADMIN, client_1.Role.SUPER_ADMIN]), async (req, res) => {
    try {
        const shopId = req.params.shopId;
        const seatId = req.params.seatId;
        const { name, type, status } = req.body;
        const ownerId = req.user.userId;
        // Verify shop ownership
        const shop = await database_1.default.shop.findFirst({ where: { id: shopId, ownerId } });
        if (!shop) {
            res.status(404).json({ error: 'Shop not found or you are not the owner' });
            return;
        }
        const seat = await database_1.default.seat.update({
            where: { id: seatId },
            data: {
                ...(name && { name }),
                ...(type && { type }),
                ...(status && { status })
            }
        });
        res.json({ message: 'Seat updated', seat });
    }
    catch (error) {
        console.error('Edit seat error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}); // Allocate seat to a barber
router.post('/:seatId/allocate', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.BARBER, client_1.Role.SHOP_ADMIN, client_1.Role.SUPER_ADMIN]), async (req, res) => {
    try {
        const shopId = req.params.shopId;
        const seatId = req.params.seatId;
        const userId = req.user.userId;
        const role = req.user.role;
        // Who are we allocating? If Barber calls, it's themselves. If Admin, body must provide barberId.
        let barberProfileId = req.body.barberProfileId;
        if (role === client_1.Role.BARBER) {
            const profile = await database_1.default.barberProfile.findUnique({ where: { userId } });
            if (!profile || profile.shopId !== shopId) {
                res.status(403).json({ error: 'You are not a barber in this shop' });
                return;
            }
            barberProfileId = profile.id;
        }
        if (!barberProfileId) {
            res.status(400).json({ error: 'Barber Profile ID is required' });
            return;
        }
        // Check if seat is currently occupied
        const seat = await database_1.default.seat.findUnique({ where: { id: seatId, shopId } });
        if (!seat) {
            res.status(404).json({ error: 'Seat not found' });
            return;
        }
        if (seat.assignedBarberId) {
            res.status(400).json({ error: 'Seat is already occupied' });
            return;
        }
        // Update seat to assign barber
        const updatedSeat = await database_1.default.seat.update({
            where: { id: seatId },
            data: { assignedBarberId: barberProfileId }
        });
        res.json({ message: 'Seat allocated successfully', seat: updatedSeat });
    }
    catch (error) {
        console.error('Allocate seat error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Deallocate (remove) barber from a seat
router.post('/:seatId/deallocate', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.BARBER, client_1.Role.SHOP_ADMIN, client_1.Role.SUPER_ADMIN]), async (req, res) => {
    try {
        const shopId = req.params.shopId;
        const seatId = req.params.seatId;
        const userId = req.user.userId;
        const role = req.user.role;
        const seat = await database_1.default.seat.findUnique({ where: { id: seatId, shopId } });
        if (!seat) {
            res.status(404).json({ error: 'Seat not found' });
            return;
        }
        if (role === client_1.Role.BARBER) {
            // Barbers can only deallocate themselves
            const profile = await database_1.default.barberProfile.findUnique({ where: { userId } });
            if (!profile || seat.assignedBarberId !== profile.id) {
                res.status(403).json({ error: 'You can only release your own seat' });
                return;
            }
        }
        else {
            // Admin check: verify shop ownership
            const shop = await database_1.default.shop.findFirst({ where: { id: shopId, ownerId: userId } });
            if (!shop) {
                res.status(403).json({ error: 'Not authorized to manage this shop' });
                return;
            }
        }
        const updatedSeat = await database_1.default.seat.update({
            where: { id: seatId },
            data: { assignedBarberId: null }
        });
        res.json({ message: 'Seat deallocated successfully', seat: updatedSeat });
    }
    catch (error) {
        console.error('Deallocate seat error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
//# sourceMappingURL=seatRoutes.js.map