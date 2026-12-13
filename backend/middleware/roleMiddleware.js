
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json({
        success: false,
        message: "Authentication required."
      });
    }

    const userRole = req.user.role.name;

    console.log("Authenticated role:", userRole);
    console.log("Allowed roles:", allowedRoles);

    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource."
      });
    }

    next();
  };
};

module.exports = { authorize };
