import { JwtPayload } from 'jsonwebtoken';
export declare const generateToken: (payload: string | object | Buffer) => string;
export declare const verifyToken: (token: string) => JwtPayload;
//# sourceMappingURL=jwt.d.ts.map