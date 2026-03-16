"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = __importDefault(require("../config/database"));
const client_1 = require("@prisma/client");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)({ mergeParams: true });
// Add a service to a shop
router.post('/', authMiddleware_1.authenticate, (0, authMiddleware_1.authorize)([client_1.Role.SHOP_ADMIN, client_1.Role.SUPER_ADMIN]), async (req, res) => {
    try {
        const shopId = req.params.shopId;
        const ownerId = req.user.userId;
        const name = req.body.name;
        const price = parseFloat(req.body.price ?? req.body.costInShop ?? 0);
        const duration = parseInt(req.body.duration ?? 30);
        const imageBase64 = req.body.imageBase64;
        // Auto-generate code from name
        const code = req.body.code || name.toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 10);
        const category = req.body.category || 'GENERAL';
        if (!name) {
            res.status(400).json({ error: 'Service name is required' });
            return;
        }
        // Verify shop ownership
        const shop = await database_1.default.shop.findFirst({ where: { id: shopId, ownerId } });
        if (!shop) {
            res.status(404).json({ error: 'Shop not found or you are not the owner' });
            return;
        }
        const service = await database_1.default.service.create({
            data: {
                shopId,
                name,
                code,
                category,
                duration,
                costInShop: price,
                costHomeVisit: req.body.costHomeVisit ? parseFloat(req.body.costHomeVisit) : null,
                barberIncentive: req.body.barberIncentive ? parseFloat(req.body.barberIncentive) : 0,
                status: req.body.status || 'ACTIVE',
            }
        });
        res.status(201).json({ message: 'Service added', service: { ...service, price: service.costInShop, imageBase64 } });
    }
    catch (error) {
        console.error('Add service error:', error);
        res.status(500).json({ error: 'Internal server error', detail: String(error) });
    }
});
// List services in a shop
router.get('/', async (req, res) => {
    try {
        const shopId = req.params.shopId;
        const services = await database_1.default.service.findMany({ where: { shopId } });
        res.json({ services });
    }
    catch (error) {
        console.error('List services error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});
exports.default = router;
//# sourceMappingURL=serviceRoutes.js.map