import { Router, Response } from 'express';
import prisma from '../config/database';import { Role, AppointmentStatus } from '@prisma/client';
import { authenticate, authorize, AuthRequest } from '../middleware/authMiddleware';

const router = Router({ mergeParams: true });


// Book an appointment (Customer or Admin on behalf of Customer)
router.post('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const shopId = req.params.shopId as string;
    const { serviceIds, barberId, time, homeVisit } = req.body;
    const userId = req.user!.userId;
    const userRole = req.user!.role;

    // Validate shop exists
    const shop = await prisma.shop.findUnique({ where: { id: shopId } });
    if (!shop) {
      res.status(404).json({ error: 'Shop not found' });
      return;
    }

    // Determine the customerId. If Admin is booking, they should provide a customerId in body, else it's the logged-in user
    let customerId = userId;
    if (userRole === Role.SHOP_ADMIN || userRole === Role.SUPER_ADMIN) {
        if (req.body.customerId) {
            customerId = req.body.customerId;
        } else {
             res.status(400).json({ error: 'customerId is required when Admin books an appointment' });
             return;
        }
    }

    const appointmentTime = new Date(time);

    // Create the appointment and link services
    const appointment = await prisma.appointment.create({
      data: {
        shopId,
        customerId,
        barberId: barberId || null,
        time: appointmentTime,
        homeVisit: homeVisit || false,
        status: AppointmentStatus.BOOKED,
        services: {
          create: serviceIds.map((serviceId: string) => ({
            serviceId
          }))
        }
      },
      include: {
        services: {
            include: { service: true }
        }
      }
    });

    res.status(201).json({ message: 'Appointment booked successfully', appointment });
  } catch (error) {
    console.error('Book appointment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// View shop queue (Waitlist / Today's Appointments)
router.get('/queue', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const shopId = req.params.shopId as string;
    
    // Get today's start and end date
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const queue = await prisma.appointment.findMany({
      where: {
        shopId,
        time: {
            gte: today,
            lt: tomorrow
        },
        status: {
            in: [AppointmentStatus.BOOKED, AppointmentStatus.WAITING, AppointmentStatus.IN_PROGRESS]
        }
      },
      orderBy: {
        time: 'asc'
      },
      include: {
        customer: { select: { name: true } },
        barber: { select: { user: { select: { name: true } } } },
        services: { select: { service: { select: { name: true, duration: true } } } }
      }
    });

    // Smart Queue Timer Logic calculation could go here 
    // Example: add up durations of previous WAITING/IN_PROGRESS appointments
    
    res.json({ queue });
  } catch (error) {
    console.error('Fetch queue error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update appointment status (Admin or Assigned Barber)
router.put('/:appointmentId/status', authenticate, authorize([Role.SHOP_ADMIN, Role.BARBER, Role.SUPER_ADMIN]), async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const appointmentId = req.params.appointmentId as string;
        const { status, seatId } = req.body;
        const userId = req.user!.userId;
        const userRole = req.user!.role;

        const appointment = await prisma.appointment.findUnique({ 
            where: { id: appointmentId },
            include: { shop: true, barber: true }
        });

        if (!appointment) {
            res.status(404).json({ error: 'Appointment not found' });
            return;
        }

        // Access check
        if (userRole === Role.SHOP_ADMIN && appointment.shop.ownerId !== userId) {
            res.status(403).json({ error: 'Unauthorized: Not the shop owner' });
            return;
        }

        if (userRole === Role.BARBER && appointment.barber?.userId !== userId) {
            res.status(403).json({ error: 'Unauthorized: You are not assigned to this appointment' });
            return;
        }

        const validStatuses = Object.values(AppointmentStatus);
        if (!validStatuses.includes(status)) {
            res.status(400).json({ error: 'Invalid status' });
            return;
        }

        const updateData: any = { status };
        if (seatId && (status === AppointmentStatus.IN_PROGRESS)) {
            updateData.seatId = seatId;
        }

        const updated = await prisma.appointment.update({
            where: { id: appointmentId },
            data: updateData
        });

        res.json({ message: 'Status updated', updated });
    } catch (error) {
        console.error('Update appointment status error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});





export default router;
