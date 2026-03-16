import { Router, Response } from 'express';
import prisma from '../config/database';import { Role } from '@prisma/client';
import { authenticate, authorize, AuthRequest } from '../middleware/authMiddleware';

const router = Router();


// Onboard a new shop
router.post('/onboard', authenticate, authorize([Role.SHOP_ADMIN, Role.SUPER_ADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, mobile, email, address, city, state, gpsLocation, numSeats, openTime, closeTime, weeklyHolidays, homeVisit } = req.body;
    const ownerId = req.user!.userId;

    const shop = await prisma.shop.create({
      data: {
        ownerId,
        name,
        mobile,
        email,
        address,
        city,
        state,
        gpsLocation,
        numSeats: parseInt(numSeats) || 1,
        openTime,
        closeTime,
        weeklyHolidays,
        homeVisit: homeVisit === true || homeVisit === 'true',
        pointsBalance: 1000 // default as per PRD
      }
    });

    res.status(201).json({ message: 'Shop onboarded successfully', shop });
  } catch (error) {
    console.error('Shop onboarding error:', error);
    res.status(500).json({ error: 'Internal server error while onboarding shop' });
  }
});

// Get shops owned by the current user
router.get('/my-shops', authenticate, authorize([Role.SHOP_ADMIN, Role.SUPER_ADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const ownerId = req.user!.userId;
    const shops = await prisma.shop.findMany({
      where: { ownerId }
    });
    
    res.json({ shops });
  } catch (error) {
    console.error('Fetch shops error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});





export default router;
