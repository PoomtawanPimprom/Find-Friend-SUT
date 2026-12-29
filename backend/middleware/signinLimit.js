const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;

// Failed attempts by address and username. Kept in memory, so each server process counts its own.
const failures = new Map();

const removeExpired = () => {
    for (const [key, { until }] of failures) {
        if (until <= Date.now()) failures.delete(key);
    }
};

/** Stops guessing the password of a user: after too many failures every attempt is refused for a while. */
const signinLimit = (req, res, next) => {
    removeExpired();
    const key = JSON.stringify([req.ip, req.body.username]);
    if (failures.get(key)?.count >= MAX_FAILURES) {
        return res.status(429).json({ message: 'ใส่รหัสผ่านผิดหลายครั้งเกินไป รอ 15 นาทีแล้วลองอีกครั้ง' });
    }
    req.signinFailed = () => {
        const { count = 0, until = Date.now() + WINDOW_MS } = failures.get(key) ?? {};
        failures.set(key, { count: count + 1, until });
    };
    req.signinSucceeded = () => failures.delete(key);
    return next();
};

module.exports = signinLimit;
