// Lets async route handlers send their errors to the error handler.
export const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
