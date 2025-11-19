class State {
  static size = 15;
  constructor() {
    this.clearAll();
  }
  clearAll() {
    this.soloGames = [];
    this.selectedSoloIndex = 0;
    this.games = [];
    this.selectedDuoIndex = 0;
    this.selectedGame = null;
    this.selectedTabIndex = 1;
    this.completedGames = [];
    this.chats = [];
    this.selectedChat = null;
    this.selectedChatIndex = -1;
    this.opponentId = null; // required for starting a new game with an identified opponent
    this.currentPage = "game";
    }
  updateOnlineStatus(playerId, isOnline) {
    const length = Math.max(this.games.length, this.chats.length);
    for (let index = 0; index < length; index++) {
      //update chats data
      if (index < this.chats.length) {
        const chat = this.chats[index];
        if (chat.players) {
          for (const player of chat.players) {
            if (player.id === playerId) {
              player.status = isOnline ? "online" : "offline";
            }
          }
        }
      }
      //update games data
      if (index < this.games.length) {
        const game = this.games[index];
        if (game.players) {
          for (const player of game.players) {
            if (player.id === playerId) {
              player.status = isOnline ? "online" : "offline";
            }
          }
        }
      }
      //update completed games data
      if (index < this.completedGames.length) {
        const game = this.completedGames[index];
        if (game.players) {
          for (const player of game.players) {
            if (player.id === playerId) {
              player.status = isOnline ? "online" : "offline";
            }
          }
        }
      }
    }
  }
}
module.exports = State;
