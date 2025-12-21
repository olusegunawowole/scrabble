import axios from "axios";
const config = require("./config.json");
const BASE_URL = config.baseUrl;
const addCred = config.withCredentials;

export const fetchActiveGames = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/active`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return [];
  }
};
export const fetchCompletedGames = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/completed`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return [];
  }
};

export const swapTiles = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/swap-tiles`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const fetchOne = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/one`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const checkGameStatus = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/status`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};
export const checkPlayerGameStatus = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/player-game-status`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const updateGameStatus = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/update-status`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const resign = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/resign`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const createNewGame = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/create`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const passTurn = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/pass-turn`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const submitMove = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/submit`;
    const res = await axios.put(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

//////////Solo Game APIs start here

export const fetchSoloGames = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/solo`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return [];
  }
};

export const submitSoloMove = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/solo-submit`;
    const res = await axios.put(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const passSoloTurn = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/solo-pass`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const fetchSoloHint = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/solo-show-hint`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const swapSoloTiles = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/solo-swap-tiles`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const restartSoloGame = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/solo-restart`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

////////// Stats APIs starts here

export const fetchStats = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/stats`;
    const res = await axios.post(url, data); //{data}, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const fetchPlayerStats = async (data) => {
  try {
    const url = `${BASE_URL}/api/game/player-stats`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};
