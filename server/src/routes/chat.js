const controller = require("../controllers/chat");
const { requireAuth } = require("../../config/authJwt");

module.exports = (router) => {
  router.route("/chat").get(requireAuth, controller.showAll);
  router.route("/chat/find").post(requireAuth, controller.showPlayerChats);
  router.route("/chat/find-one").post(requireAuth, controller.showOne);
  router.route("/chat/create").post(requireAuth, controller.createRecord);
  router.route("/chat/message/create").post(requireAuth, controller.createMessageRecord);
  router.route("/chat/message/mark-as-read").put(requireAuth, controller.markMessagesAsRead);
 };
