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
// Add a barber to a shop
router.post('/', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.SHOP_ADMIN, client_1.Role.SUPER_ADMIN]), async (req, res) => {
    try {
        const shopId = req.params.shopId;
        const { userId, experience, specialization, incentivePlan, status } = req.body;
        const ownerId = req.user.userId;
        // Verify shop ownership
        const shop = await database_1.default.shop.findFirst({ where: { id: shopId, ownerId } });
        if (!shop) {
            res.status(404).json({ error: 'Shop not found or limited permissions' });
            return;
        }
        // Verify the user exists and is a barber
        const user = await database_1.default.user.findUnique({ where: { id: userId } });
        if (!user || user.role !== client_1.Role.BARBER) {
            res.status(400).json({ error: 'Invalid user or user is not a BARBER' });
            return;
        }
        const barberProfile = await database_1.default.barberProfile.create({
            data: {
                userId,
                shopId,
                experience: experience ? parseInt(experience) : null,
                specialization,
                incentivePlan,
                status: status || 'ACTIVE'
            }
        });
        // Log the allocation
        await database_1.default.barberAllocationLog.create({
            data: {
                shopId,
                barberId: userId,
                adminId: ownerId,
                action: 'ALLOCATED'
            }
        });
        res.status(201).json({ message: 'Barber profile created', barberProfile });
    }
    catch (error) {
        console.error('Add barber error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// List barbers in a shop
router.get('/', async (req, res) => {
    try {
        const shopId = req.params.shopId;
        const barbers = await database_1.default.barberProfile.findMany({
            where: { shopId },
            include: {
                user: { select: { name: true, mobile: true, email: true } },
                assignedSeats: true
            }
        });
        res.json({ barbers });
    }
    catch (error) {
        console.error('List barbers error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Remove a barber from a shop
router.delete('/:barberId', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.SHOP_ADMIN, client_1.Role.SUPER_ADMIN]), async (req, res) => {
    try {
        const shopId = req.params.shopId;
        const barberId = req.params.barberId;
        const ownerId = req.user.userId;
        // Verify shop ownership
        const shop = await database_1.default.shop.findFirst({ where: { id: shopId, ownerId } });
        if (!shop) {
            res.status(404).json({ error: 'Shop not found or limited permissions' });
            return;
        }
        // Verify the barber profile belongs to this shop
        const barberProfile = await database_1.default.barberProfile.findUnique({ where: { id: barberId, shopId } });
        if (!barberProfile) {
            res.status(404).json({ error: 'Barber not found in this shop' });
            return;
        }
        // First unassign them from any seats in this shop
        await database_1.default.seat.updateMany({
            where: { shopId, assignedBarberId: barberId },
            data: { assignedBarberId: null }
        });
        // Then delete the profile linking them to the shop
        await database_1.default.barberProfile.delete({
            where: { id: barberId }
        });
        // Log the deallocation
        // Note: The barber's user ID is what's stored in barberProfile.userId
        await database_1.default.barberAllocationLog.create({
            data: {
                shopId,
                barberId: barberProfile.userId,
                adminId: ownerId,
                action: 'DEALLOCATED'
            }
        });
        res.json({ message: 'Barber removed successfully' });
    }
    catch (error) {
        console.error('Remove barber error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
//# sourceMappingURL=barberRoutes.js.map