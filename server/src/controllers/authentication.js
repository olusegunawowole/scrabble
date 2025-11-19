const db = require("../../models");
require("dotenv").config();
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const { sendEmail } = require("../helper/email");
const message = require("../../constants/messages.json");
const { convertPhotoToBase64 } = require("../helper/utils");

// create json web token
const maxAge = 3 * 60 * 60; // 3 hours
const createToken = (id) => {
  return jwt.sign({ id }, process.env.secret, {
    expiresIn: maxAge,
  });
};

const signup = async (req, res) => {
  try {
    const data = req.body;
    if (!data.userName || data.userName.trim().length === 0) {
      data.userName = await createUserName();
    }
    // Generate a random token
    const token = crypto.randomBytes(64).toString("hex");
    // Hash token
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    data.confirmationToken = hashedToken;
    data.dateCreated = new Date();
    await db.player.create(data);
    // Send the plain confirmation url to the user's email
    const confirmationUrl = `${data.frontendUrl}${token}`;
    console.log("\n\n\nConfirmation link:", confirmationUrl, "\n\n\n");

    const mailOptions = {
      to: data.email,
      subject: "Complete Your Registration – Confirm Your Account",
      template: "confirmEmail",
      context: {
        firstName: data.firstName,
        companyName: "Word Titans",
        email: "support@wordtitans.ca",
        year: 2025,
        url: confirmationUrl,
      },
    };
    const message = await sendEmail(
      mailOptions.to,
      mailOptions.subject,
      mailOptions.template,
      mailOptions.context
    );
    console.log(`Email sent successfully! Response: ${message.response}`);
    res.status(201).json({
      status: "success",
      message: "Confirmation link sent to the user's email",
    });
  } catch (err) {
    console.log(err);
    res.send(err.message);
  }
};

const confirmAccount = async (req, res) => {
  try {
    const clientIp = req.connection.remoteAddress;
    const userAgent = req.headers["user-agent"];
    //Hash the plain token
    const confirmationtoken = crypto
      .createHash("sha256")
      .update(req.params.confirmationtoken)
      .digest("hex");
    console.log("eq.params.confirmationtoken", req.params.confirmationtoken);
    //Find user based on the parameter token
    const user = await db.player.findOne({
      attributes: [
        "id",
        "firstName",
        "lastName",
        "userName",
        "email",
        "isActivated",
        "country",
        "stateProvince",
        "confirmationToken",
        "photo",
      ],
      where: {
        confirmationToken: confirmationtoken,
      },
    });
    if (!user) {
      // If user is null, the token is invalid or expired
      return res.status(400).json({
        error: message.invalidToken,
      });
    }

    //Update user object
    user.set({
      confirmationToken: null,
      isActivated: true,
      lastSeen: new Date(),
      status: "online",
    });
    await user.save();
    const token = createToken(user.email);
    res.cookie("jwt", token, { httpOnly: true, maxAge: maxAge * 1000 });

    const session = await db.userSession.create({
      userId: user.id,
      sessionToken: token,
    });

    await db.userSessionLog.create({
      userId: user.id,
      sessionId: session.id,
      ipAddress: clientIp,
      userAgent,
    });

    res.status(201).json({ user });
  } catch (err) {
    console.log(err);
    res.send(err.message);
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;
  const clientIp = req.connection.remoteAddress;
  const userAgent = req.headers["user-agent"];
  try {
    if (!email || !password) {
      return res.status(400).json({ error: message.loginError });
    }
    // Check if the email exists
    const user = await db.player.findOne({
      attributes: [
        "id",
        "firstName",
        "lastName",
        "userName",
        "email",
        "country",
        "stateProvince",
        "password",
        "isActivated",
        "photo",
      ],
      where: { email: email.toLowerCase() },
    });
    if (user) {
      const auth = await bcrypt.compare(password, user.password); // Check if the passwords matched
      if (auth) {
        const token = createToken(user.email);
        res.cookie("jwt", token, { httpOnly: true, maxAge: maxAge * 1000 });

        let session = await db.userSession.findOne({
          where: { userId: user.id },
        });
        if (session) {
          const log = await db.userSessionLog.findOne({
            where: { sessionId: session.id },
          });
          if (log) {
            log.logoutAt = new Date();
            await log.save();
          }
          // delete existing session
          await db.userSession.destroy({
            where: { userId: user.id },
          });
        }
        session = await db.userSession.create({
          userId: user.id,
          sessionToken: token,
        });

        await db.userSessionLog.create({
          userId: user.id,
          sessionId: session.id,
          ipAddress: clientIp,
          userAgent,
        });
        user.status = "online";
        await user.save();
        delete user.dataValues.password;
        user.photo = convertPhotoToBase64(user.photo);
        return res.status(200).send({ user });
      }
    }
    return res.status(400).json({ error: message.loginError });
  } catch (err) {
    console.log(err);
    return res.status(400).json({ errors: err.message });
  }
};

const logout = async (req, res) => {
  const token = req.cookies.jwt;
  //console.log("token", token);
  if (token) await clearSession(token);
  res.cookie("jwt", "", { maxAge: 1 });
  res.status(200).json({ message: "You've successfully logged out." });
};

// This api sends a password resetToken to user
const forgotPassword = async (req, res) => {
  try {
    // Get get user
    const { email, frontendUrl } = req.body;

    const user = await db.player.findOne({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      return res.status(202).json({
        status: "failed",
        error: "No account is associated with this email",
      });
    }

    // Generate a random reset token
    const resetToken = crypto.randomBytes(64).toString("hex");
    // Hash resetToken
    const hashedResetToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 60); // 60 min from now

    // Send the plain resetToken to the user email and update user's passwordResetToken and passwordResetTokenExpiresAt in the database
    const resetUrl = `${frontendUrl}${resetToken}`;
    console.log("\n\n\nPassword reset link:", resetUrl, "\n\n\n");
    user.set({
      passwordResetToken: hashedResetToken,
      passwordResetTokenExpiresAt: expiresAt,
    });
    await user.save();

    const mailOptions = {
      to: user.email,
      subject: "Password Change Request",
      template: "passwordReset",
      context: {
        firstName: user.firstName,
        companyName: "Word Titans",
        email: "support@wordtitans.ca",
        year: 2025,
        url: resetUrl,
      },
    };
    const message = await sendEmail(
      mailOptions.to,
      mailOptions.subject,
      mailOptions.template,
      mailOptions.context
    );
    console.log(`Email sent successfully! Response: ${message.response}`);
    res.status(200).json({
      status: "success",
      message: "password reset link sent to the user email",
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({
      error: err.message, //There is an error sending password reset email. Please try again later.
    });
  }
};

//This api enables unverified user to reset password
const resetPassword = async (req, res) => {
  //Hash the plain token
  const token = crypto
    .createHash("sha256")
    .update(req.params.token)
    .digest("hex");
  //Find user based on the parameter token
  const user = await db.player.findOne({
    where: {
      passwordResetToken: token,
      passwordResetTokenExpiresAt: { [db.Sequelize.Op.gt]: Date.now() },
    },
  });
  if (!user) {
    // If user is null, the token is invalid or expired
    return res.status(400).json({
      error: message.invalidToken,
    });
  }

  const { password, confirmPassword } = req.body;

  // Check if password and confirmPassword matched
  if (password !== confirmPassword) {
    return res.status(400).json({
      passwordError: message.notMatched,
    });
  }
  const now = new Date();

  //Update user object
  user.set({
    password: password, //Reset password
    passwordChangedAt: now,
    passwordResetToken: null,
    passwordResetTokenExpiresAt: null,
  });
  await user.save();

  res.json({
    message: message.passwordChanged,
    user: user.email,
  });
};

// This api enables verified user to change password
const resetPasswordAuth = async (req, res) => {
  const token = req.cookies.jwt;
  try {
    const result = jwt.verify(token, process.env.secret);
    const { password, newPassword, confirmNewPassword } = req.body;
    const user = await db.appUser.findOne({
      where: { email: result.id },
    });
    if (!user) {
      // This is not expected to happen
      return res.status(404).json({ error: message.notFound });
    }
    const auth = await bcrypt.compare(password, user.password); // Check if the password matched
    if (!auth) {
      return res.status(400).json({ error: message.passwordError });
    }

    // Check if the new password is valid
    const passwordCheck = validatePassword(newPassword);
    if (!passwordCheck.isValid) {
      return res.status(400).json({
        passwordError: passwordCheck.message,
      });
    }

    // Check if password and confirmPassword matched
    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({
        error: message.notMatched,
      });
    }

    user.set({
      password: newPassword, //Reset password
      passwordChangedAt: new Date(),
    });

    await user.save();
    return res.status(200).json({ message: message.passwordChanged });
  } catch (err) {
    console.log(err);
    res.status(400).json({ error: message.sessionExpired });
  }
};

const refresh = async (req, res) => {
  const token = req.cookies.jwt;
  // check json web token exists & is verified
  if (token) {
    jwt.verify(token, process.env.secret, async (err, decodedToken) => {
      if (err) {
        res.status(404).json({ message: message.sessionExpired });
      } else {
        const email = decodedToken.id;
        const user = await db.player.findOne({
          attributes: [
            "id",
            "firstName",
            "lastName",
            "userName",
            "country",
            "stateProvince",
            "email",
            "password",
            "isActivated",
            "photo",
          ],
          where: { email: email.toLowerCase() },
        });
        user.photo = convertPhotoToBase64(user.photo);
        delete user.dataValues.password;
        return res.status(200).send({ user });
      }
    });
  } else {
    res.status(404).json({ message: message.sessionExpired });
  }
};

const createUserName = async () => {
  let min = 1000;
  let max = 9999;
  let range = max - min;
  const usedNumbers = [];
  const res = await db.player.findAll({
    attributes: ["userName"],
  });
  const names = [];
  for (const name of res) {
    names.push(name.userName);
  }

  while (true) {
    const rand = Math.floor(Math.random() * (max - min + 1)) + min;
    const username = `Titan${rand}`;
    if (names.includes(username)) {
      usedNumbers.push(rand);
      if (usedNumbers.length >= range) {
        min = max;
        max = max * 2;
        range = max - min;
      }
      continue;
    }
    return username;
  }
};

const clearSession = async (token) => {
  const session = await db.userSession.findOne({
    where: { sessionToken: token },
  });
  if (session) {
    const player = await db.player.findOne({
      where: { id: session.userId },
    });
    if (player) {
      player.status = "offline";
      await player.save();
    }
    const log = await db.userSessionLog.findOne({
      where: {
        sessionId: session.id,
      },
    });
    if (log) {
      log.logoutAt = new Date();
      await log.save();
    }
    await db.userSession.destroy({
      where: { sessionToken: token },
    });
  }
};

module.exports = {
  signup,
  login,
  logout,
  forgotPassword,
  resetPassword,
  resetPasswordAuth,
  confirmAccount,
  refresh,
};
