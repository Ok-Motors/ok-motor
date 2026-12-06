// Admin sees everything; everyone else (staff) only their own records.
module.exports = (req) => (req.user.role === "admin" ? {} : { user: req.user.id });
