import { Router, Response } from 'express';
import prisma from '../config/database';
import { Role } from '@prisma/client';
import { authenticate, authorize, AuthRequest } from '../middleware/authMiddleware';

const router = Router();

// Get all barbers who are not assigned to any shop yet.
// A barber is considered unallocated if they don't have a BarberProfile.
router.get('/unallocated', authenticate, authorize([Role.SHOP_ADMIN, Role.SUPER_ADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const unallocatedBarbers = await prisma.user.findMany({
      where: {
        role: Role.BARBER,
        barberProfile: null // No profile means they aren't linked to a shop yet
      },
      select: {
        id: true,
        name: true,
        mobile: true,
        email: true,
      }
    });

    res.json({ barbers: unallocatedBarbers });
  } catch (error) {
    console.error('List unallocated barbers error:', error);
    res.status(500).json({ error: 'Internal server error fetching unallocated barbers' });
  }
});

// Get the authenticated barber's profile
router.get('/profile', authenticate, authorize([Role.BARBER]), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const barberProfile = await prisma.barberProfile.findUnique({
      where: { userId },
      include: {
        shop: {
          select: { id: true, name: true, city: true }
        }
      }
    });

    res.json({ profile: barberProfile }); // Can be null if not yet allocated
  } catch (error) {
    console.error('Get barber profile error:', error);
    res.status(500).json({ error: 'Internal server error fetching profile' });
  }
});

export default router;
