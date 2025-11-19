const game = require("./game");
const player = require("./player");
const authentication = require("./authentication");
const chat = require("./chat");

module.exports = (router) => {
  game(router);
  player(router);
  authentication(router);
  chat(router);
  return router;
};
