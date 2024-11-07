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
    origin: "https://syncdraw.netlify.app",  // Allow connections from your frontend URL
    methods: ["GET", "POST"]
  }
});

io.on("connection", (socket) => {
  console.log("New client connected:", socket.id);

  socket.on("joinRoom", (roomId) => {
    socket.join(roomId);
    socket.to(roomId).emit("newUserJoined");
    console.log(`Client ${socket.id} joined room ${roomId}`);
  });

  socket.on("drawing", (data) => {
    const { roomId, color, brushSize, x, y, isDrawing,saveHistory } = data;
 
    if(saveHistory){
    
      socket.to(roomId).emit("draw", { color, brushSize, x, y, isDrawing, saveHistory});
    }else{
      socket.to(roomId).emit("draw", { color, brushSize, x, y, isDrawing });
    }
  
  });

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
    socket.to(roomId).emit("isTwoCanvas", isTwoCanvas);
  });
 
  socket.on("Undo", (roomId) => {
  
    socket.to(roomId).emit("undo");
  });

  socket.on("Clear", (roomId) => {
   
    socket.to(roomId).emit("clear");
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

// Start the server
httpServer.listen(port, () => {
  console.log(`WebSocket server listening on port ${port}`);
});
