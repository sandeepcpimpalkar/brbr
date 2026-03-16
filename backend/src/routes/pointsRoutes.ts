import { Router, Response } from 'express';
import prisma from '../config/database';import { Role } from '@prisma/client';
import { authenticate, authorize, AuthRequest } from '../middleware/authMiddleware';

const router = Router({ mergeParams: true });


// Internal utility function to be called by Billing API
export const deductPoints = async (shopId: string, amount: number = 1): Promise<void> => {
  const shop = await prisma.shop.update({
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

// Route to get shop points balance and status
router.get('/', authenticate, authorize([Role.SHOP_ADMIN, Role.SUPER_ADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const shopId = req.params.shopId as string;
    const ownerId = req.user!.userId;

    const shop = await prisma.shop.findFirst({
      where: { id: shopId }
    });

    if (!shop) {
      res.status(404).json({ error: 'Shop not found' });
      return;
    }

    // Role check
    if (req.user!.role !== Role.SUPER_ADMIN && shop.ownerId !== ownerId) {
      res.status(403).json({ error: 'Unauthorized to view this shop points' });
      return;
    }

    res.json({
      shopId: shop.id,
      pointsBalance: shop.pointsBalance,
      isLowPoints: shop.pointsBalance < 150,
      isNegative: shop.pointsBalance < 0
    });
  } catch (error) {
    console.error('Fetch points error:', error);
    res.status(500).json({ error: 'Internal server error fetching points' });
  }
});





export default router;
