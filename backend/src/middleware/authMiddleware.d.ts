import { Request, Response, NextFunction } from 'express';
import { JwtPayload } from '../utils/auth';
import { Role } from '@prisma/client';
export interface AuthRequest extends Request {
    user?: JwtPayload;
}
export declare const authenticate: (req: AuthRequest, res: Response, next: NextFunction) => void;
export declare const authorize: (allowedRoles: Role[]) => (req: AuthRequest, res: Response, next: NextFunction) => void;
//# sourceMappingURL=authMiddleware.d.ts.map