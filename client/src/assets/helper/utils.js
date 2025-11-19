const shuffle = (arr) => {
  for (let i = arr.length - 1; i > 0; i--) {
    const rand = Math.floor(Math.random() * (i + 1));
    const temp = arr[i];
    arr[i] = arr[rand];
    arr[rand] = temp;
  }
};

const isEmpty = (text) =>
  text === null ||
  typeof text === "undefined" ||
  text.toString().trim().length === 0;


module.exports = { shuffle, isEmpty };
