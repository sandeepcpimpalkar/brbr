"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = __importDefault(require("../config/database"));
const client_1 = require("@prisma/client");
const auth_1 = require("../utils/auth");
const router = (0, express_1.Router)();
// Register a new user
router.post('/register', async (req, res) => {
    try {
        const { name, mobile, email, password, role } = req.body;
        // Default to CUSTOMER if role not provided, else use provided role
        const assignedRole = role || client_1.Role.CUSTOMER;
        // Check if user exists
        const existingUser = await database_1.default.user.findFirst({
            where: {
                OR: [{ mobile }, ...(email ? [{ email }] : [])]
            }
        });
        if (existingUser) {
            res.status(400).json({ error: 'User with this mobile or email already exists' });
            return;
        }
        const hashedPassword = await (0, auth_1.hashPassword)(password);
        const user = await database_1.default.user.create({
            data: {
                name,
                mobile,
                email,
                passwordHash: hashedPassword,
                role: assignedRole
            }
        });
        const token = (0, auth_1.generateToken)({ userId: user.id, role: user.role });
        // Return user without password
        const { passwordHash, ...userWithoutPassword } = user;
        res.status(201).json({ user: userWithoutPassword, token });
    }
    catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Login User
router.post('/login', async (req, res) => {
    try {
        const { mobile, email, password } = req.body;
        if (!password || (!mobile && !email)) {
            res.status(400).json({ error: 'Please provide mobile/email and password' });
            return;
        }
        const user = await database_1.default.user.findFirst({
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
        const isMatch = await (0, auth_1.comparePassword)(password, user.passwordHash);
        if (!isMatch) {
            res.status(401).json({ error: 'Invalid credentials' });
            return;
        }
        const token = (0, auth_1.generateToken)({ userId: user.id, role: user.role });
        const { passwordHash, ...userWithoutPassword } = user;
        res.json({ user: userWithoutPassword, token });
    }
    catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
//# sourceMappingURL=authRoutes.js.map