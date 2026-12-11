import jwt from 'jsonwebtoken';

const extractToken = (req) => {
    if (req.headers.cookie) {
        const cookies = req.headers.cookie.split(';').reduce((acc, item) => {
            const [key, val] = item.trim().split('=');
            acc[key] = val;
            return acc;
        }, {});
        if (cookies.token) return cookies.token;
    }
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        return authHeader.split(' ')[1];
    }
    return null;
};

export const verifyToken = (req, res, next) => {
    const token = extractToken(req);
    if (!token) {
        return res.status(403).json({ message: 'No token provided' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ message: 'Invalid or expired token' });
    }
};

export const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Access denied: insufficient permissions' });
        }
        next();
    };
};