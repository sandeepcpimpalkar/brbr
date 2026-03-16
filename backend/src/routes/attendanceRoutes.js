"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = __importDefault(require("../config/database"));
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)({ mergeParams: true });
// Mark attendance check-in
router.post('/checkin', authMiddleware_1.authenticate, async (req, res) => {
    try {
        const shopId = req.params.shopId;
        const { seatId } = req.body;
        const userId = req.user.userId;
        // Verify barber profile exists in this shop
        const barberProfile = await database_1.default.barberProfile.findFirst({
            where: { userId, shopId }
        });
        if (!barberProfile) {
            res.status(404).json({ error: 'Barber profile not found in this shop' });
            return;
        }
        const attendance = await database_1.default.attendance.create({
            data: {
                barberId: barberProfile.id,
                seatId,
                checkIn: new Date()
            }
        });
        res.status(201).json({ message: 'Check-in successful', attendance });
    }
    catch (error) {
        console.error('Check-in error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
// Mark attendance check-out
router.put('/checkout/:attendanceId', authMiddleware_1.authenticate, async (req, res) => {
    try {
        const attendanceId = req.params.attendanceId;
        const userId = req.user.userId;
        const attendance = await database_1.default.attendance.findUnique({
            where: { id: attendanceId }
        });
        const barberProfile = await database_1.default.barberProfile.findUnique({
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
        const updatedAttendance = await database_1.default.attendance.update({
            where: { id: attendanceId },
            data: {
                checkOut: checkOutTime,
                activeHours
            }
        });
        res.json({ message: 'Check-out successful', attendance: updatedAttendance });
    }
    catch (error) {
        console.error('Check-out error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
//# sourceMappingURL=attendanceRoutes.js.map