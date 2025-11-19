const controller = require("../controllers/player");
const { requireAuth } = require("../../config/authJwt");

module.exports = (router) => {
router.route("/player/status-offline").post(requireAuth, controller.updateOnlineStatus);
router.route("/player/check/email").post(requireAuth, controller.emailExists);
router.route("/player/check/username").post(requireAuth, controller.usernameExists);
router.route("/player").put(requireAuth, controller.updateRecord);
 };
