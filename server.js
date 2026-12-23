// server.js
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";

const app = express();
const port = process.env.PORT || 3001;

// Create an HTTP server
const httpServer = createServer(app);

// Initialize Socket.io with CORS settings
const io = new Server(httpServer, {
  cors: {
    origin: ["http://localhost:3000", "https://syncdraw.netlify.app"],  // Allow connections from frontend URLs
    methods: ["GET", "POST"]
  }
});

io.on("connection", (socket) => {
  console.log("New client connected:", socket.id);


  socket.on("joinRoom", (roomId) => {
    const room = io.sockets.adapter.rooms.get(roomId) || new Set();

    if (room.size >= 2) {
      // ❌ Room full hai, naye user ko reject kar do
      socket.emit("roomFull");
      return;
    }
    socket.join(roomId);
    socket.to(roomId).emit("newUserJoined", { frndSocketId: socket.id });
    socket.roomId = roomId;
    console.log(`Client ${socket.id} joined room ${roomId}`);
  });

socket.on("ping-check", ({ id }) => {
  socket.emit("pong-check", { id }); // Echo back same id
});


  socket.on("msg", ({ msgInput, roomId }) => {
    io.to(roomId).emit("recieveMsg", { msgInput, socketId: socket.id });
  });


  socket.on("endCall", ({ roomId }) => {
    io.to(roomId).emit("callEnded", { socketId: socket.id });
  });



  socket.on("declineCall", ({ roomId, to }) => {
    io.to(to).emit("callDeclined");
  });


  // WebRTC signaling events
  socket.on("callUser", ({ roomId, offer }) => {
    socket.to(roomId).emit("receiveCall", { offer, from: socket.id });
  });

  socket.on("answerCall", ({ answer, to }) => {
    io.to(to).emit("callAnswered", { answer });
  });
  socket.on("callDurationOn", (roomId) => {
    const targetRoom = roomId || socket.roomId;
    if (targetRoom) {
      io.to(targetRoom).emit("callDurationON");
    }
  });

  socket.on("iceCandidate", ({ candidate, to }) => {

    io.to(to).emit("receiveIceCandidate", { candidate });
  });

  socket.on("drawing", (data) => {
    const { roomId, color, brushSize, x, y, isDrawing, saveHistory, frndDrawingMode } = data;

    if (saveHistory) {
      socket.to(roomId).emit("draw", { color, brushSize, x, y, isDrawing, saveHistory, frndDrawingMode });
    } else {
      socket.to(roomId).emit("draw", { color, brushSize, x, y, isDrawing, frndDrawingMode });
    }

  });

  socket.on("drawshape", (data) => {
    const { roomId, startX, startY, x, y, drawingMode, color, brushSize } = data;

    socket.to(roomId).emit("drawShape", { startX, startY, x, y, drawingMode, color, brushSize });
  });
  socket.on("allow-decline-drawing", ({ frndDrawing }) => {
    if (socket.roomId) {
      socket.to(socket.roomId).emit("allow-decline-drawing", { frndDrawing });
    }
  })
  socket.on("userName", (data) => {
    const { roomId, name } = data;
    socket.to(roomId).emit("frndName", name);
  });

  socket.on("frndCursor", (data) => {
    const { roomId, x, y } = data;
    socket.to(roomId).emit("frndCursorXY", { x, y });
  });

  socket.on("setIsTwoCanvas", (data) => {

    const { roomId, isTwoCanvas } = data;
    socket.to(roomId).emit("isTwoCanvas", { isTwoCanvas, socketId: socket.id });
  });

  socket.on("Undo", (roomId) => {

    socket.to(roomId).emit("undo");
  });

  socket.on("Clear", (roomId) => {

    socket.to(roomId).emit("clear");
  });

  socket.on("disconnect", (roomId) => {
    if (socket.roomId) {
      socket.to(socket.roomId).emit("frndDisconnected");
    }
    console.log("Client disconnected:", socket.id);
  });
});

// Start the server
httpServer.listen(port, () => {
  console.log(`WebSocket server listening on port ${port}`);
});
