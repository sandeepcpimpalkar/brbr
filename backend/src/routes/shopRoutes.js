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
// Onboard a new shop
router.post('/onboard', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.SHOP_ADMIN, client_1.Role.SUPER_ADMIN]), async (req, res) => {
    try {
        const { name, mobile, email, address, city, state, gpsLocation, numSeats, openTime, closeTime, weeklyHolidays, homeVisit } = req.body;
        const ownerId = req.user.userId;
        const shop = await database_1.default.shop.create({
            data: {
                ownerId,
                name,
                mobile,
                email,
                address,
                city,
                state,
                gpsLocation,
                numSeats: parseInt(numSeats) || 1,
                openTime,
                closeTime,
                weeklyHolidays,
                homeVisit: homeVisit === true || homeVisit === 'true',
                pointsBalance: 1000 // default as per PRD
            }
        });
        res.status(201).json({ message: 'Shop onboarded successfully', shop });
    }
    catch (error) {
        console.error('Shop onboarding error:', error);
        res.status(500).json({ error: 'Internal server error while onboarding shop' });
    }
});
// Get shops owned by the current user
router.get('/my-shops', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.SHOP_ADMIN, client_1.Role.SUPER_ADMIN]), async (req, res) => {
    try {
        const ownerId = req.user.userId;
        const shops = await database_1.default.shop.findMany({
            where: { ownerId }
        });
        res.json({ shops });
    }
    catch (error) {
        console.error('Fetch shops error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
//# sourceMappingURL=shopRoutes.js.map