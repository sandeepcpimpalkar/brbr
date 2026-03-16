import { Router, Response } from 'express';
import prisma from '../config/database';import { Role, AppointmentStatus, PaymentStatus } from '@prisma/client';
import { authenticate, authorize, AuthRequest } from '../middleware/authMiddleware';
import { deductPoints } from './pointsRoutes';

const router = Router({ mergeParams: true });


// Generate a bill from a completed or in-progress appointment
router.post('/generate/:appointmentId', authenticate, authorize([Role.SHOP_ADMIN, Role.SUPER_ADMIN, Role.BARBER]), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const appointmentId = req.params.appointmentId as string;
        const shopId = req.params.shopId as string;
        const { discount, paymentMethod } = req.body;

        const appointment = await prisma.appointment.findUnique({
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
       const bill = await prisma.$transaction(async (tx) => {
           // Create bill
           const newBill = await tx.bill.create({
               data: {
                   shopId,
                   appointmentId,
                   customerId: appointment.customerId,
                   amount: finalAmount,
                   discount: appliedDiscount,
                   paymentMethod: paymentMethod || 'CASH',
                   paymentStatus: PaymentStatus.COMPLETED,
                   pointsDeducted: 1
               }
           });

           // Update Appointment Status
           await tx.appointment.update({
               where: { id: appointmentId },
               data: { status: AppointmentStatus.COMPLETED }
           });

           return newBill;
       });

       // Trigger Point Deduction Logic (Using utility from pointsRoutes)
       await deductPoints(shopId, 1);

       res.status(201).json({ message: 'Bill generated successfully', bill });

    } catch (error) {
        console.error('Billing error:', error);
        res.status(500).json({ error: 'Internal server error while generating bill' });
    }
});

// View Bills for a Shop
router.get('/', authenticate, authorize([Role.SHOP_ADMIN, Role.SUPER_ADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const shopId = req.params.shopId as string;
        const userId = req.user!.userId;
        const userRole = req.user!.role;

        // Validation for shop owner
        const shop = await prisma.shop.findUnique({ where: { id: shopId }});
        if (!shop || (userRole === Role.SHOP_ADMIN && shop.ownerId !== userId)) {
             res.status(403).json({ error: 'Unauthorized' });
             return;
        }

        const bills = await prisma.bill.findMany({ 
            where: { shopId },
            orderBy: { createdAt: 'desc' }
        });

        res.json({ bills });
    } catch (error) {
        console.error('Fetch bills error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});





export default router;
