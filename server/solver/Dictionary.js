class TrieNode {
  constructor() {
    this.children = {}; // Dictionary to hold child nodes
    this.isEndOfWord = false; // Indicates if the node represents the end of a word
    this.word = null; // Optional: Store the word at this node
    this.meaning = null; // Optional: Store the meaning of the word
  }
}

class Trie {
  constructor() {
    this.root = new TrieNode();
    this.size = 0; // To keep track of the number of words in the trie
  const dict = require("./dictionary.json");
  // const dict = require("./sample/dictionary.json");
    for (let element of dict) {
      this.insert(element.word, element.meaning);
    }
  }

  insert(word, meaning) {
    let node = this.root;
    for (const char of word) {
      if (!node.children[char]) {
        node.children[char] = new TrieNode();
      }
      node = node.children[char];
    }
    node.isEndOfWord = true;
    node.word = word;
    if (meaning) {
      node.meaning = meaning;
    }
    this.size++;
  }
  /**
   *
   * @param word to find
   * @return LetterNode of the word. It returns null if word is not find.
   */
  find(word) {
    word = word.toUpperCase();
    let node = this.root;
    for (const char of word) {
      if (!node.children[char]) {
        return null;
      }
      node = node.children[char];
    }
    return node;
  }

  /**
   *
   * @param word to check if it is a valid
   * @return true if word is valid or false if otherwise
   */
  isWord(word) {
    const node = this.find(word);
    if (!node) {
      return false;
    }
    return node.isEndOfWord;
  }

  /**
   *
   * @param word to search for in the dictionary
   * @return true if the word is found in the dictionary or false if otherwise.
   */
  search(word) {
    let node = this.root;
    for (const char of word) {
      if (!node.children[char]) {
        return false;
      }
      node = node.children[char];
    }
    return node.isEndOfWord;
  }

  startsWith(prefix) {
    let node = this.root;
    for (const char of prefix) {
      if (!node.children[char]) {
        return false;
      }
      node = node.children[char];
    }
    return true;
  }
  getMeaning(word) {
    if (!word) {
      return null;
    }
    const node = this.find(word.toUpperCase().trim());
    if (node) {
      return node.meaning;
    }
    return null;
  }
}

module.exports = Trie;
