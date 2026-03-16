import { Router, Response } from 'express';
import prisma from '../config/database';import { Role, PaymentStatus } from '@prisma/client';
import { authenticate, authorize, AuthRequest } from '../middleware/authMiddleware';

const router = Router({ mergeParams: true });


// Get Daily Sales Report
router.get('/daily-sales', authenticate, authorize([Role.SHOP_ADMIN, Role.SUPER_ADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const shopId = req.params.shopId as string;
        const ownerId = req.user!.userId;
        const dateStr = req.query.date as string;

        // Verify Shop
        const shop = await prisma.shop.findUnique({ where: { id: shopId }});
        if (!shop || (req.user!.role !== Role.SUPER_ADMIN && shop.ownerId !== ownerId)) {
            res.status(403).json({ error: 'Unauthorized to view reports for this shop' });
            return;
        }

        const targetDate = dateStr ? new Date(dateStr) : new Date();
        targetDate.setHours(0, 0, 0, 0);
        
        const nextDate = new Date(targetDate);
        nextDate.setDate(targetDate.getDate() + 1);

        const bills = await prisma.bill.findMany({
            where: {
                shopId,
                paymentStatus: PaymentStatus.COMPLETED,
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
    } catch (error) {
        console.error('Daily sales report error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});





export default router;
