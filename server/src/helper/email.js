require("dotenv").config();

const nodemailer = require("nodemailer");
const hbs = require("nodemailer-express-handlebars");

// Configure transporter with YAHOO credentials
const transporter = nodemailer.createTransport({
  service: "yahoo",
  secure: false,
  auth: {
    user: process.env.EMAIL,
    pass: process.env.EMAIL_PASSWORD,
  },
});

// Configure Handlebars plugin in Nodemailer
const hbsOptions = {
  viewEngine: {
    partialsDir: "views",
    layoutsDir: "views",
    defaultLayout: false,
  },
  viewPath: "views",
};

transporter.use("compile", hbs(hbsOptions));

async function sendEmail(to, subject, template, context) {
  //Configure email options like from, to, subject, message, attachments, template...
  const mailOptions = {
    from: `World Titans Team<${process.env.EMAIL}>`,
    to,
    subject,
    template,
    context,
  };
  // Send email options using the transporter
  return await transporter.sendMail(mailOptions);
}
module.exports = {
  sendEmail,
};
