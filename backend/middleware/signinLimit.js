const { createHash } = require('node:crypto');

const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;

// Failed attempts by address and username. Kept in memory, so each server process counts its own.
// The oldest come first, because an entry keeps its place and its end time until it is removed.
const failures = new Map();

const removeExpired = () => {
    for (const [key, { until }] of failures) {
        if (until > Date.now()) return;
        failures.delete(key);
    }
};

/**
 * Stops guessing the password of a user: after too many failures every attempt is refused for a while.
 * An attempt counts as a failure from the start, so that sending many at once does not help.
 * The route calls `req.signinAttempt` when it turns out not to be one.
 */
const signinLimit = (req, res, next) => {
    const { username } = req.body;
    // Mongoose also finds a user by { _id: username, ... }, which would get a counter of its own every time
    if (typeof username !== 'string') {
        return res.status(404).json({ message: 'ไม่พบข้อมูลผู้ใช้งาน' });
    }

    removeExpired();
    // Hashed, so that a long username takes no more memory than a short one
    const key = createHash('sha256').update(JSON.stringify([req.ip, username])).digest('base64');
    const entry = failures.get(key) ?? { count: 0, until: Date.now() + WINDOW_MS };
    if (entry.count >= MAX_FAILURES) {
        return res.status(429).json({ message: 'ใส่รหัสผ่านผิดหลายครั้งเกินไป รอ 15 นาทีแล้วลองอีกครั้ง' });
    }
    entry.count++;
    failures.set(key, entry);

    req.signinAttempt = {
        succeeded: () => failures.delete(key),
        /** No password was checked: the user does not exist, or something went wrong. */
        ignore: () => {
            entry.count--;
            if (!entry.count && failures.get(key) === entry) failures.delete(key);
        },
    };
    return next();
};

module.exports = signinLimit;
