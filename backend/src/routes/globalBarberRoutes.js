"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = __importDefault(require("../config/database"));
const client_1 = require("@prisma/client");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
// Get all barbers who are not assigned to any shop yet.
// A barber is considered unallocated if they don't have a BarberProfile.
router.get('/unallocated', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.SHOP_ADMIN, client_1.Role.SUPER_ADMIN]), async (req, res) => {
    try {
        const unallocatedBarbers = await database_1.default.user.findMany({
            where: {
                role: client_1.Role.BARBER,
                barberProfile: null // No profile means they aren't linked to a shop yet
            },
            select: {
                id: true,
                name: true,
                mobile: true,
                email: true,
            }
        });
        res.json({ barbers: unallocatedBarbers });
    }
    catch (error) {
        console.error('List unallocated barbers error:', error);
        res.status(500).json({ error: 'Internal server error fetching unallocated barbers' });
    }
});
// Get the authenticated barber's profile
router.get('/profile', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.BARBER]), async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const barberProfile = await database_1.default.barberProfile.findUnique({
            where: { userId },
            include: {
                shop: {
                    select: { id: true, name: true, city: true }
                }
            }
        });
        res.json({ profile: barberProfile }); // Can be null if not yet allocated
    }
    catch (error) {
        console.error('Get barber profile error:', error);
        res.status(500).json({ error: 'Internal server error fetching profile' });
    }
});
exports.default = router;
//# sourceMappingURL=globalBarberRoutes.js.map