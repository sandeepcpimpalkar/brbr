import { Router, Response } from 'express';
import prisma from '../config/database';import { Role } from '@prisma/client';
import { authenticate, AuthRequest } from '../middleware/authMiddleware';

const router = Router({ mergeParams: true });


// Mark attendance check-in
router.post('/checkin', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const shopId = req.params.shopId as string;
    const { seatId } = req.body;
    const userId = req.user!.userId;

    // Verify barber profile exists in this shop
    const barberProfile = await prisma.barberProfile.findFirst({
      where: { userId, shopId }
    });

    if (!barberProfile) {
      res.status(404).json({ error: 'Barber profile not found in this shop' });
      return;
    }

    const attendance = await prisma.attendance.create({
      data: {
        barberId: barberProfile.id,
        seatId,
        checkIn: new Date()
      }
    });

    res.status(201).json({ message: 'Check-in successful', attendance });
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark attendance check-out
router.put('/checkout/:attendanceId', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const attendanceId = req.params.attendanceId as string;
    const userId = req.user!.userId;

    const attendance = await prisma.attendance.findUnique({
      where: { id: attendanceId }
    });
    
    const barberProfile = await prisma.barberProfile.findUnique({
      where: { userId }
    });

    if (!attendance || !barberProfile || attendance.barberId !== barberProfile.id) {
      res.status(404).json({ error: 'Attendance record not found or unauthorized' });
      return;
    }

    if (attendance.checkOut) {
      res.status(400).json({ error: 'Already checked out' });
      return;
    }

    const checkOutTime = new Date();
    // Calculate active hours
    const diffMs = checkOutTime.getTime() - attendance.checkIn.getTime();
    const activeHours = diffMs / (1000 * 60 * 60);

    const updatedAttendance = await prisma.attendance.update({
      where: { id: attendanceId },
      data: {
        checkOut: checkOutTime,
        activeHours
      }
    });

    res.json({ message: 'Check-out successful', attendance: updatedAttendance });
  } catch (error) {
    console.error('Check-out error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});





export default router;
