import { Router, Response } from 'express';
import prisma from '../config/database';import { Role } from '@prisma/client';
import { authenticate, authorize, AuthRequest } from '../middleware/authMiddleware';

const router = Router({ mergeParams: true });


// Add a seat to a shop
router.post('/', authenticate, authorize([Role.SHOP_ADMIN, Role.SUPER_ADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const shopId = req.params.shopId as string;
    const { name, type, status } = req.body;
    const ownerId = req.user!.userId;

    // Verify shop ownership
    const shop = await prisma.shop.findFirst({ where: { id: shopId, ownerId } });
    if (!shop) {
      res.status(404).json({ error: 'Shop not found or you are not the owner' });
      return;
    }

    const seat = await prisma.seat.create({
      data: {
        shopId,
        name,
        type: type || 'REGULAR',
        status: status || 'ACTIVE'
      }
    });

    res.status(201).json({ message: 'Seat added', seat });
  } catch (error) {
    console.error('Add seat error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// List seats in a shop
router.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const shopId = req.params.shopId as string;
    const seats = await prisma.seat.findMany({ 
      where: { shopId }, 
      orderBy: { name: 'asc' },
      include: {
        assignedBarber: {
          include: { user: { select: { name: true, mobile: true } } }
        }
      }
    });
    res.json({ seats });
  } catch (error) {
    console.error('List seats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Edit a seat
router.put('/:seatId', authenticate, authorize([Role.SHOP_ADMIN, Role.SUPER_ADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const shopId = req.params.shopId as string;
    const seatId = req.params.seatId as string;
    const { name, type, status } = req.body;
    const ownerId = req.user!.userId;

    // Verify shop ownership
    const shop = await prisma.shop.findFirst({ where: { id: shopId, ownerId } });
    if (!shop) {
      res.status(404).json({ error: 'Shop not found or you are not the owner' });
      return;
    }

    const seat = await prisma.seat.update({
      where: { id: seatId },
      data: {
        ...(name && { name }),
        ...(type && { type }),
        ...(status && { status })
      }
    });

    res.json({ message: 'Seat updated', seat });
  } catch (error) {
    console.error('Edit seat error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});// Allocate seat to a barber
router.post('/:seatId/allocate', authenticate, authorize([Role.BARBER, Role.SHOP_ADMIN, Role.SUPER_ADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const shopId = req.params.shopId as string;
    const seatId = req.params.seatId as string;
    const userId = req.user!.userId;
    const role = req.user!.role;
    
    // Who are we allocating? If Barber calls, it's themselves. If Admin, body must provide barberId.
    let barberProfileId = req.body.barberProfileId;
    
    if (role === Role.BARBER) {
      const profile = await prisma.barberProfile.findUnique({ where: { userId } });
      if (!profile || profile.shopId !== shopId) {
        res.status(403).json({ error: 'You are not a barber in this shop' });
        return;
      }
      barberProfileId = profile.id;
    }

    if (!barberProfileId) {
      res.status(400).json({ error: 'Barber Profile ID is required' });
      return;
    }

    // Check if seat is currently occupied
    const seat = await prisma.seat.findUnique({ where: { id: seatId, shopId } });
    if (!seat) {
      res.status(404).json({ error: 'Seat not found' });
      return;
    }
    if (seat.assignedBarberId) {
      res.status(400).json({ error: 'Seat is already occupied' });
      return;
    }

    // Update seat to assign barber
    const updatedSeat = await prisma.seat.update({
      where: { id: seatId },
      data: { assignedBarberId: barberProfileId }
    });

    res.json({ message: 'Seat allocated successfully', seat: updatedSeat });
  } catch (error) {
    console.error('Allocate seat error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Deallocate (remove) barber from a seat
router.post('/:seatId/deallocate', authenticate, authorize([Role.BARBER, Role.SHOP_ADMIN, Role.SUPER_ADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const shopId = req.params.shopId as string;
    const seatId = req.params.seatId as string;
    const userId = req.user!.userId;
    const role = req.user!.role;

    const seat = await prisma.seat.findUnique({ where: { id: seatId, shopId } });
    if (!seat) {
      res.status(404).json({ error: 'Seat not found' });
      return;
    }

    if (role === Role.BARBER) {
      // Barbers can only deallocate themselves
      const profile = await prisma.barberProfile.findUnique({ where: { userId } });
      if (!profile || seat.assignedBarberId !== profile.id) {
        res.status(403).json({ error: 'You can only release your own seat' });
        return;
      }
    } else {
      // Admin check: verify shop ownership
      const shop = await prisma.shop.findFirst({ where: { id: shopId, ownerId: userId } });
      if (!shop) {
        res.status(403).json({ error: 'Not authorized to manage this shop' });
        return;
      }
    }

    const updatedSeat = await prisma.seat.update({
      where: { id: seatId },
      data: { assignedBarberId: null }
    });

    res.json({ message: 'Seat deallocated successfully', seat: updatedSeat });
  } catch (error) {
    console.error('Deallocate seat error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
