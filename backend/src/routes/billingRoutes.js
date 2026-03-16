"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = __importDefault(require("../config/database"));
const client_1 = require("@prisma/client");
const authMiddleware_1 = require("../middleware/authMiddleware");
const pointsRoutes_1 = require("./pointsRoutes");
const router = (0, express_1.Router)({ mergeParams: true });
// Generate a bill from a completed or in-progress appointment
router.post('/generate/:appointmentId', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.SHOP_ADMIN, client_1.Role.SUPER_ADMIN, client_1.Role.BARBER]), async (req, res) => {
    try {
        const appointmentId = req.params.appointmentId;
        const shopId = req.params.shopId;
        const { discount, paymentMethod } = req.body;
        const appointment = await database_1.default.appointment.findUnique({
            where: { id: appointmentId },
            include: {
                services: { include: { service: true } },
                shop: true,
                bill: true
            }
        });
        if (!appointment || appointment.shopId !== shopId) {
            res.status(404).json({ error: 'Appointment not found in this shop' });
            return;
        }
        if (appointment.bill) {
            res.status(400).json({ error: 'Bill already generated for this appointment' });
            return;
        }
        // Check shop points before allowing billing
        if (appointment.shop.pointsBalance < 0) {
            console.log(`[WARNING] Shop ${shopId} point balance is negative. Generating bill anyway (as per PRD restriction logic).`);
        }
        // Calculate total amount from services
        let totalAmount = appointment.services.reduce((acc, curr) => {
            return acc + (appointment.homeVisit ? (curr.service.costHomeVisit || curr.service.costInShop) : curr.service.costInShop);
        }, 0);
        const appliedDiscount = discount ? parseFloat(discount) : 0;
        const finalAmount = Math.max(0, totalAmount - appliedDiscount);
        // 1. Transactionally update the appointment to COMPLETED 
        // 2. Generate the Bill
        // 3. Deduct the Point
        const bill = await database_1.default.$transaction(async (tx) => {
            // Create bill
            const newBill = await tx.bill.create({
                data: {
                    shopId,
                    appointmentId,
                    customerId: appointment.customerId,
                    amount: finalAmount,
                    discount: appliedDiscount,
                    paymentMethod: paymentMethod || 'CASH',
                    paymentStatus: client_1.PaymentStatus.COMPLETED,
                    pointsDeducted: 1
                }
            });
            // Update Appointment Status
            await tx.appointment.update({
                where: { id: appointmentId },
                data: { status: client_1.AppointmentStatus.COMPLETED }
            });
            return newBill;
        });
        // Trigger Point Deduction Logic (Using utility from pointsRoutes)
        await (0, pointsRoutes_1.deductPoints)(shopId, 1);
        res.status(201).json({ message: 'Bill generated successfully', bill });
    }
    catch (error) {
        console.error('Billing error:', error);
        res.status(500).json({ error: 'Internal server error while generating bill' });
    }
});
// View Bills for a Shop
router.get('/', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.SHOP_ADMIN, client_1.Role.SUPER_ADMIN]), async (req, res) => {
    try {
        const shopId = req.params.shopId;
        const userId = req.user.userId;
        const userRole = req.user.role;
        // Validation for shop owner
        const shop = await database_1.default.shop.findUnique({ where: { id: shopId } });
        if (!shop || (userRole === client_1.Role.SHOP_ADMIN && shop.ownerId !== userId)) {
            res.status(403).json({ error: 'Unauthorized' });
            return;
        }
        const bills = await database_1.default.bill.findMany({
            where: { shopId },
            orderBy: { createdAt: 'desc' }
        });
        res.json({ bills });
    }
    catch (error) {
        console.error('Fetch bills error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
//# sourceMappingURL=billingRoutes.js.map