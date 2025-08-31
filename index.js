const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const axios = require("axios");
const authRoutes = require("./routes/auth");
const messageRoutes = require("./routes/messages");
const app = express();
const socket = require("socket.io");
require("dotenv").config();



app.use(cors());
app.use(express.json());

mongoose
  .connect(process.env.MONGO_URL, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    console.log("DB Connetion Successfull");
  })
  .catch((err) => {
    console.log(err.message);
  });

app.get("/ping", (_req, res) => {
  return res.json({ msg: "Ping Successful" });
});

const multiavatar = require("@multiavatar/multiavatar")

function generateAvatar(userId, gender) {
  const seed = `${gender}_${userId}`

  return multiavatar(seed);
}

app.get("/avatar/user/:gender/:id", (req, res) => {
  try {
    const { id, gender } = req.params;

    const svgCode = generateAvatar(id, gender);


    const buffer = Buffer.from(svgCode);
    res.json({ image: buffer.toString("base64") });
    // res.send(`<img src="data:image/svg+xml;base64,${buffer.toString("base64")}" />`);
  } catch (err) {
    res.status(500).json({ error: "Failed to generate avatar" });
  }
});


app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);

const server = app.listen(process.env.PORT || 3001, () =>
  console.log(`Server started on ${process.env.PORT || 3001}`)
);
const io = socket(server, {
  cors: {
    origin: "http://localhost:3000",
    credentials: true,
  },
});

global.onlineUsers = new Map();
io.on("connection", (socket) => {
  global.chatSocket = socket;
  socket.on("add-user", (userId) => {
    onlineUsers.set(userId, socket.id);
  });

  socket.on("send-msg", (data) => {
    const sendUserSocket = onlineUsers.get(data.to);
    if (sendUserSocket) {
      socket.to(sendUserSocket).emit("msg-recieve", data.msg);
    }
  });
});
