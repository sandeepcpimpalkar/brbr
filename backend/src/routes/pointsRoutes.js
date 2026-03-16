"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deductPoints = void 0;
const express_1 = require("express");
const database_1 = __importDefault(require("../config/database"));
const client_1 = require("@prisma/client");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)({ mergeParams: true });
// Internal utility function to be called by Billing API
const deductPoints = async (shopId, amount = 1) => {
    const shop = await database_1.default.shop.update({
        where: { id: shopId },
        data: {
            pointsBalance: {
                decrement: amount
            }
        }
    });
    if (shop.pointsBalance < 150) {
        // Triggers low point alert notification logic for the Shop Owner
        // E.g., send push notification, email, or webhook.
        console.log(`[ALERT] Shop ${shop.name} (${shop.id}) has a low points balance: ${shop.pointsBalance}`);
    }
};
exports.deductPoints = deductPoints;
// Route to get shop points balance and status
router.get('/', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.SHOP_ADMIN, client_1.Role.SUPER_ADMIN]), async (req, res) => {
    try {
        const shopId = req.params.shopId;
        const ownerId = req.user.userId;
        const shop = await database_1.default.shop.findFirst({
            where: { id: shopId }
        });
        if (!shop) {
            res.status(404).json({ error: 'Shop not found' });
            return;
        }
        // Role check
        if (req.user.role !== client_1.Role.SUPER_ADMIN && shop.ownerId !== ownerId) {
            res.status(403).json({ error: 'Unauthorized to view this shop points' });
            return;
        }
        res.json({
            shopId: shop.id,
            pointsBalance: shop.pointsBalance,
            isLowPoints: shop.pointsBalance < 150,
            isNegative: shop.pointsBalance < 0
        });
    }
    catch (error) {
        console.error('Fetch points error:', error);
        res.status(500).json({ error: 'Internal server error fetching points' });
    }
});
exports.default = router;
//# sourceMappingURL=pointsRoutes.js.map