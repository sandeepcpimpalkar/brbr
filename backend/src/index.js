"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const database_1 = __importDefault(require("./config/database"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const port = process.env.PORT || 3000;
app.use((0, cors_1.default)());
app.use(express_1.default.json({ limit: '10mb' }));
// Root Endpoint for Browser testing
app.get('/', (req, res) => {
    res.send('💈 Welcome to the Smart Barber API! The server is running successfully.');
});
// Health Check Endpoint
app.get('/health', async (req, res) => {
    try {
        // Simple query to verify DB connection
        await database_1.default.$queryRaw `SELECT 1`;
        res.json({ status: 'UP', database: 'connected' });
    }
    catch (error) {
        console.error('Database connection failed:', error);
        res.status(500).json({ status: 'UP', database: 'disconnected', error: String(error) });
    }
});
// Routes
const authRoutes_1 = __importDefault(require("./routes/authRoutes"));
const shopRoutes_1 = __importDefault(require("./routes/shopRoutes"));
const seatRoutes_1 = __importDefault(require("./routes/seatRoutes"));
const serviceRoutes_1 = __importDefault(require("./routes/serviceRoutes"));
const barberRoutes_1 = __importDefault(require("./routes/barberRoutes"));
const attendanceRoutes_1 = __importDefault(require("./routes/attendanceRoutes"));
const pointsRoutes_1 = __importDefault(require("./routes/pointsRoutes"));
const appointmentRoutes_1 = __importDefault(require("./routes/appointmentRoutes"));
const billingRoutes_1 = __importDefault(require("./routes/billingRoutes"));
const reportRoutes_1 = __importDefault(require("./routes/reportRoutes"));
const globalBarberRoutes_1 = __importDefault(require("./routes/globalBarberRoutes"));
app.use('/api/auth', authRoutes_1.default);
app.use('/api/shops', shopRoutes_1.default);
app.use('/api/barbers', globalBarberRoutes_1.default);
app.use('/api/shops/:shopId/seats', seatRoutes_1.default);
app.use('/api/shops/:shopId/services', serviceRoutes_1.default);
app.use('/api/shops/:shopId/barbers', barberRoutes_1.default);
app.use('/api/shops/:shopId/attendance', attendanceRoutes_1.default);
app.use('/api/shops/:shopId/points', pointsRoutes_1.default);
app.use('/api/shops/:shopId/appointments', appointmentRoutes_1.default);
app.use('/api/shops/:shopId/bills', billingRoutes_1.default);
app.use('/api/shops/:shopId/reports', reportRoutes_1.default);
// Start Server
app.listen(port, () => {
    console.log(`Smart Barber API running on http://localhost:${port}`);
});
//# sourceMappingURL=index.js.map