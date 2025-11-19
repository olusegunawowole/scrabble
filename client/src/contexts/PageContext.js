import React from "react";

const PageContext = React.createContext();

const pageItems = [
  "login",
  "signup",
  "checkMail",
  "forgotPassword",
  "resetPassword",
  "newPassword",
  "passwordChanged",
  "game",
  "completedGame",
  "chat",
  "setting",
];

export const PageProvider = ({ children }) => {
  const [page, setPage] = React.useState({ login: true });
  const navigateTo = (page) => {
    const pageData = {};
    for (let item of pageItems) {
      pageData[item] = false;
    }
    pageData[page] = true;
    setPage(pageData);
  };

  return (
    <PageContext.Provider value={{ page, navigateTo }}>
      {children}
    </PageContext.Provider>
  );
};

export default PageContext;
