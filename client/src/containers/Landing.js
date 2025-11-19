import { useContext } from "react";
import PageContext from "../contexts/PageContext.js";
import Login from "../components/forms/Login.js";
import Singup from "../components/forms/Signup.js";
import ForgotPassword from "../components/forms/ForgotPassword.js";
import CheckMail from "../components/forms/CheckMail.js";
import PasswordChanged from "../components/forms/PasswordChanged.js";

function LandingPage() {
  const pageContext = useContext(PageContext);

  return (
    <>
      {pageContext.page.login && <Login />}
      {pageContext.page.signup && <Singup />}
      {pageContext.page.forgotPassword && <ForgotPassword />}
      {pageContext.page.checkMail && <CheckMail />}
      {pageContext.page.passwordChanged && <PasswordChanged />}
    </>
  );
}

export default LandingPage;
