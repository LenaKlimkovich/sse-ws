import { randomUUID } from "node:crypto";
import http from "node:http";
import bodyParser from "body-parser";
import cors from "cors";
import express from "express";
import pino from "pino";
import pinoPretty from "pino-pretty";
import WebSocket, { WebSocketServer } from "ws";

const app = express();
const logger = pino(pinoPretty());

app.use(cors());
app.use(bodyParser.json());

app.use((req, res, next) => {
  res.setHeader("Content-Type", "application/json");
  next();
});

let userState = [];

app.post("/new-user", (req, res) => {
  const { name } = req.body;

  if (!name) {
    return res.status(400).send(
      JSON.stringify({
        status: "error",
        message: "Name is required"
      })
    );
  }

  const exists = userState.find((u) => u.name === name);
  if (exists) {
    return res.status(409).send(
      JSON.stringify({
        status: "error",
        message: "This name is already taken!"
      })
    );
  }

  const newUser = { id: randomUUID(), name };
  userState.push(newUser);

  logger.info(`New user created: ${JSON.stringify(newUser)}`);

  res.send(
    JSON.stringify({
      status: "ok",
      user: newUser
    })
  );
});


const server = http.createServer(app);
const wsServer = new WebSocketServer({ server });

wsServer.on("connection", (ws) => {
  // отправляем список пользователей новому клиенту
  ws.send(JSON.stringify(userState));

  ws.on("message", (msg, isBinary) => {
    const received = JSON.parse(msg);
    logger.info(`WS message: ${JSON.stringify(received)}`);

    // очистка всех пользователей
    if (received.type === "clearUsers") {
      userState = [];
      broadcast(JSON.stringify(userState));
      return;
    }

    // выход пользователя
    if (received.type === "exit") {
      const idx = userState.findIndex((u) => u.id === received.user.id);
      if (idx !== -1) userState.splice(idx, 1);
      broadcast(JSON.stringify(userState));
      return;
    }

    // вход пользователя
    if (received.type === "join") {
      const exists = userState.find((u) => u.id === received.user.id);
      if (!exists) userState.push(received.user);
      broadcast(JSON.stringify(userState));
      return;
    }

    // отправка сообщения
    if (received.type === "send") {
      broadcast(msg, isBinary);
      return;
    }
  });
});

function broadcast(data, isBinary = false) {
  [...wsServer.clients]
    .filter((c) => c.readyState === WebSocket.OPEN)
    .forEach((c) => c.send(data, { binary: isBinary }));
}


const port = process.env.PORT || 3000;

server.listen(port, () => {
  logger.info(`Server started on http://localhost:${port}`);
});
