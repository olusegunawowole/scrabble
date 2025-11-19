import axios from "axios";
const config = require("./config.json");
const BASE_URL = config.baseUrl;
const addCred = config.withCredentials;

export const update = async (data) => {
  try {
    const url = `${BASE_URL}/api/player`;
    const res = await axios.put(url,data, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
};

export const emailExists = async (email)=>{
    try {
    const url = `${BASE_URL}/api/player/check/email`;
    const res = await axios.post(url, {email}, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
}
export const usernameExists = async (userName)=>{
    try {
    const url = `${BASE_URL}/api/player/check/username`;
    const res = await axios.post(url, {userName}, addCred);
    return res.data;
  } catch (err) {
    console.log(err);
    return null;
  }
}