import { Route, Routes } from "react-router-dom";
import "./style.css";

import Main from "./containers/Main";
import NewPassword from "./components/forms/NewPassword";
import Landing from "./containers/Landing";
import Confirmation from "./components/forms/Confirmation";
import PageNotFound from "./components/static/PageNotFound";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/reset-password/:id" element={<NewPassword />} />
      <Route path="/complete-signup/:token" element={<Confirmation />} />
      <Route path="/main" element={<Main />} />
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
}

export default App;
