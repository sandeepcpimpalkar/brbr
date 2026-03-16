import { Router, Response } from 'express';
import prisma from '../config/database';import { Role } from '@prisma/client';
import { authenticate, authorize, AuthRequest } from '../middleware/authMiddleware';

const router = Router({ mergeParams: true });


// Add a service to a shop
router.post('/', authenticate, authorize([Role.SHOP_ADMIN, Role.SUPER_ADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const shopId = req.params.shopId as string;
    const ownerId = req.user!.userId;

    const name: string = req.body.name;
    const price: number = parseFloat(req.body.price ?? req.body.costInShop ?? 0);
    const duration: number = parseInt(req.body.duration ?? 30);
    const imageBase64: string | undefined = req.body.imageBase64;

    // Auto-generate code from name
    const code: string = (req.body.code as string) || name.toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 10);
    const category: string = (req.body.category as string) || 'GENERAL';

    if (!name) {
      res.status(400).json({ error: 'Service name is required' });
      return;
    }

    // Verify shop ownership
    const shop = await prisma.shop.findFirst({ where: { id: shopId, ownerId } });
    if (!shop) {
      res.status(404).json({ error: 'Shop not found or you are not the owner' });
      return;
    }

    const service = await prisma.service.create({
      data: {
        shopId,
        name,
        code,
        category,
        duration,
        costInShop: price,
        costHomeVisit: req.body.costHomeVisit ? parseFloat(req.body.costHomeVisit) : null,
        barberIncentive: req.body.barberIncentive ? parseFloat(req.body.barberIncentive) : 0,
        status: req.body.status || 'ACTIVE',
      }
    });

    res.status(201).json({ message: 'Service added', service: { ...service, price: service.costInShop, imageBase64 } });
  } catch (error) {
    console.error('Add service error:', error);
    res.status(500).json({ error: 'Internal server error', detail: String(error) });
  }
});

// List services in a shop
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const shopId = req.params.shopId as string;
    const services = await prisma.service.findMany({ where: { shopId } });
    res.json({ services });
  } catch (error) {
    console.error('List services error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});





export default router;
