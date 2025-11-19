import axios from "axios";
const config = require("./config.json");
const BASE_URL = config.baseUrl;
const addCred = config.withCredentials;

export const fetchOne = async (data) => {
  try {
    const url = `${BASE_URL}/api/chat/find-one`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const fetchPlayerChat = async (data) => {
  try {
    const url = `${BASE_URL}/api/chat/find`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const createChat = async (data) => {
  try {
    const url = `${BASE_URL}/api/chat/create`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const createMessage = async (data) => {
  try {
    const url = `${BASE_URL}/api/chat/message/create`;
    const res = await axios.post(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return;
  }
};

export const markMessagesAsRead = async (data) => {
  try {
    const url = `${BASE_URL}/api/chat/message/mark-as-read`;
    const res = await axios.put(url, data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return;
  }
};