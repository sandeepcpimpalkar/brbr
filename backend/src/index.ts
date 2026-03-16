import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import prisma from './config/database';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;


app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Root Endpoint for Browser testing
app.get('/', (req: Request, res: Response) => {
  res.send('💈 Welcome to the Smart Barber API! The server is running successfully.');
});

// Health Check Endpoint
app.get('/health', async (req: Request, res: Response) => {
  try {
    // Simple query to verify DB connection
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'UP', database: 'connected' });
  } catch (error) {
    console.error('Database connection failed:', error);
    res.status(500).json({ status: 'UP', database: 'disconnected', error: String(error) });
  }
});

// Routes
import authRoutes from './routes/authRoutes';
import shopRoutes from './routes/shopRoutes';
import seatRoutes from './routes/seatRoutes';
import serviceRoutes from './routes/serviceRoutes';
import barberRoutes from './routes/barberRoutes';
import attendanceRoutes from './routes/attendanceRoutes';
import pointsRoutes from './routes/pointsRoutes';
import appointmentRoutes from './routes/appointmentRoutes';
import billingRoutes from './routes/billingRoutes';
import reportRoutes from './routes/reportRoutes';
import globalBarberRoutes from './routes/globalBarberRoutes';

app.use('/api/auth', authRoutes);
app.use('/api/shops', shopRoutes);
app.use('/api/barbers', globalBarberRoutes);
app.use('/api/shops/:shopId/seats', seatRoutes);
app.use('/api/shops/:shopId/services', serviceRoutes);
app.use('/api/shops/:shopId/barbers', barberRoutes);
app.use('/api/shops/:shopId/attendance', attendanceRoutes);
app.use('/api/shops/:shopId/points', pointsRoutes);
app.use('/api/shops/:shopId/appointments', appointmentRoutes);
app.use('/api/shops/:shopId/bills', billingRoutes);
app.use('/api/shops/:shopId/reports', reportRoutes);

// Start Server
app.listen(port, () => {
  console.log(`Smart Barber API running on http://localhost:${port}`);
});
