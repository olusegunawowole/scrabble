const controller = require("../controllers/game");
const { requireAuth } = require("../../config/authJwt");

module.exports = (router) => {
  router.route("/game/stats").post(requireAuth, controller.showGameStats);
  router.route("/game/player-stats").post(requireAuth, controller.showPlayerStats);
  router.route("/game/pass-turn").post(requireAuth, controller.passTurn);
  router.route("/game/active").post(requireAuth, controller.showActive);
  router.route("/game/completed").post(requireAuth, controller.showCompleted);
  router.route("/game/resign").post(requireAuth, controller.resign);
  router.route("/game/update-status").post(requireAuth, controller.updateGameStatus);

  router.route("/game/swap-tiles").post(requireAuth, controller.swapTiles);
  router.route("/game/one").post(requireAuth, controller.showOne);
  router.route("/game/create").post(requireAuth, controller.createGame);
  router.route("/game/submit").put(requireAuth, controller.submitMove);
  router.route("/game/challenge-response").post(requireAuth, controller.challengeResponse);
  router.route("/game/status").post(requireAuth, controller.showGameStatus);
  router.route("/game/player-game-status").post(requireAuth, controller.showPlayerGameStatus);
  router.route("/game/solo").post(requireAuth, controller.showSolo);
  router.route("/game/solo-pass").post(requireAuth, controller.passSoloTurn);
  router.route("/game/solo-restart").post(requireAuth, controller.restartSoloGame);
  router.route("/game/solo-submit").put(requireAuth, controller.submitSoloMove);
  router.route("/game/solo-swap-tiles").post(requireAuth, controller.swapSoloTiles);
  router.route("/game/solo-show-hint").post(requireAuth, controller.showSoloHint);
};
