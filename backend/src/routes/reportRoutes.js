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
// Get Daily Sales Report
router.get('/daily-sales', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.SHOP_ADMIN, client_1.Role.SUPER_ADMIN]), async (req, res) => {
    try {
        const shopId = req.params.shopId;
        const ownerId = req.user.userId;
        const dateStr = req.query.date;
        // Verify Shop
        const shop = await database_1.default.shop.findUnique({ where: { id: shopId } });
        if (!shop || (req.user.role !== client_1.Role.SUPER_ADMIN && shop.ownerId !== ownerId)) {
            res.status(403).json({ error: 'Unauthorized to view reports for this shop' });
            return;
        }
        const targetDate = dateStr ? new Date(dateStr) : new Date();
        targetDate.setHours(0, 0, 0, 0);
        const nextDate = new Date(targetDate);
        nextDate.setDate(targetDate.getDate() + 1);
        const bills = await database_1.default.bill.findMany({
            where: {
                shopId,
                paymentStatus: client_1.PaymentStatus.COMPLETED,
                createdAt: {
                    gte: targetDate,
                    lt: nextDate
                }
            }
        });
        const totalRevenue = bills.reduce((acc, curr) => acc + curr.amount, 0);
        const totalBills = bills.length;
        res.json({
            date: targetDate.toISOString().split('T')[0],
            totalRevenue,
            totalBills,
            bills
        });
    }
    catch (error) {
        console.error('Daily sales report error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
//# sourceMappingURL=reportRoutes.js.map