/* On recherche dans la collection Membership si l'utilisateur connecté est un administrateur de l'organisation spécifiée.*/
// middleware/guards/isOrgAdmin.js
const Membership = require('../../models/membership.model');

const isOrgAdmin = async (req, res, next) => {
  try {
    const orgId = req.params.orgId || req.body.orgId;

    if (!orgId) {
        return res.status(400).json({ message: 'errors.guards.orgIdMissing' });
    }

    const membership = await Membership.findOne({
      userId: req.user._id,
      orgId,
      role: 'admin',
    });

    if (!membership) {
            return res.status(403).json({
        message: 'errors.guards.orgAdminRequired' 
      });
    }

    req.membership = membership;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = isOrgAdmin;