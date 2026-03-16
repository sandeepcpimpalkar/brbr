import { Router, Response } from 'express';
import prisma from '../config/database';import { Role } from '@prisma/client';
import { authenticate, authorize, AuthRequest } from '../middleware/authMiddleware';

const router = Router({ mergeParams: true });


// Add a barber to a shop
router.post('/', authenticate, authorize([Role.SHOP_ADMIN, Role.SUPER_ADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const shopId = req.params.shopId as string;
    const { userId, experience, specialization, incentivePlan, status } = req.body;
    const ownerId = req.user!.userId;

    // Verify shop ownership
    const shop = await prisma.shop.findFirst({ where: { id: shopId, ownerId } });
    if (!shop) {
      res.status(404).json({ error: 'Shop not found or limited permissions' });
      return;
    }

    // Verify the user exists and is a barber
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== Role.BARBER) {
      res.status(400).json({ error: 'Invalid user or user is not a BARBER' });
      return;
    }

    const barberProfile = await prisma.barberProfile.create({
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
    await prisma.barberAllocationLog.create({
      data: {
        shopId,
        barberId: userId,
        adminId: ownerId,
        action: 'ALLOCATED'
      }
    });

    res.status(201).json({ message: 'Barber profile created', barberProfile });
  } catch (error) {
    console.error('Add barber error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// List barbers in a shop
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const shopId = req.params.shopId as string;
    const barbers = await prisma.barberProfile.findMany({ 
      where: { shopId },
      include: { 
        user: { select: { name: true, mobile: true, email: true } },
        assignedSeats: true
      }
    });
    res.json({ barbers });
  } catch (error) {
    console.error('List barbers error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Remove a barber from a shop
router.delete('/:barberId', authenticate, authorize([Role.SHOP_ADMIN, Role.SUPER_ADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const shopId = req.params.shopId as string;
    const barberId = req.params.barberId as string;
    const ownerId = req.user!.userId;

    // Verify shop ownership
    const shop = await prisma.shop.findFirst({ where: { id: shopId, ownerId } });
    if (!shop) {
      res.status(404).json({ error: 'Shop not found or limited permissions' });
      return;
    }

    // Verify the barber profile belongs to this shop
    const barberProfile = await prisma.barberProfile.findUnique({ where: { id: barberId, shopId } });
    if (!barberProfile) {
      res.status(404).json({ error: 'Barber not found in this shop' });
      return;
    }

    // First unassign them from any seats in this shop
    await prisma.seat.updateMany({
      where: { shopId, assignedBarberId: barberId },
      data: { assignedBarberId: null }
    });

    // Then delete the profile linking them to the shop
    await prisma.barberProfile.delete({
      where: { id: barberId }
    });

    // Log the deallocation
    // Note: The barber's user ID is what's stored in barberProfile.userId
    await prisma.barberAllocationLog.create({
      data: {
        shopId,
        barberId: barberProfile.userId,
        adminId: ownerId,
        action: 'DEALLOCATED'
      }
    });

    res.json({ message: 'Barber removed successfully' });
  } catch (error) {
    console.error('Remove barber error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
