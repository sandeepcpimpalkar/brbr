import { Router, Request, Response } from 'express';
import prisma from '../config/database';import { Role } from '@prisma/client';
import { hashPassword, comparePassword, generateToken } from '../utils/auth';

const router = Router();


// Register a new user
router.post('/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, mobile, email, password, role } = req.body;

    // Default to CUSTOMER if role not provided, else use provided role
    const assignedRole = role || Role.CUSTOMER;

    // Check if user exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ mobile }, ...(email ? [{ email }] : [])]
      }
    });

    if (existingUser) {
      res.status(400).json({ error: 'User with this mobile or email already exists' });
      return;
    }

    const hashedPassword = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name,
        mobile,
        email,
        passwordHash: hashedPassword,
        role: assignedRole
      }
    });

    const token = generateToken({ userId: user.id, role: user.role });
    
    // Return user without password
    const { passwordHash, ...userWithoutPassword } = user;
    res.status(201).json({ user: userWithoutPassword, token });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login User
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { mobile, email, password } = req.body;

    if (!password || (!mobile && !email)) {
      res.status(400).json({ error: 'Please provide mobile/email and password' });
      return;
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          ...(mobile ? [{ mobile }] : []),
          ...(email ? [{ email }] : [])
        ]
      }
    });

    if (!user || !user.passwordHash) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const isMatch = await comparePassword(password, user.passwordHash);

    if (!isMatch) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const token = generateToken({ userId: user.id, role: user.role });
    const { passwordHash, ...userWithoutPassword } = user;

    res.json({ user: userWithoutPassword, token });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});





export default router;
