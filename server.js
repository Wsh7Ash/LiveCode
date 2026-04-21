const WebSocket = require('ws');
const http = require('http');
const fs = require('fs');
const path = require('path');

const server = http.createServer((req, res) => {
  const filePath = req.url === '/' ? '/index.html' : req.url;
  const fullPath = path.join(__dirname, 'public', filePath);
  
  try {
    const content = fs.readFileSync(fullPath);
    const ext = path.extname(fullPath);
    const contentType = {
      '.html': 'text/html',
      '.js': 'application/javascript',
      '.css': 'text/css'
    }[ext] || 'text/plain';
    
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  } catch (err) {
    res.writeHead(404);
    res.end('Not found');
  }
});

const wss = new WebSocket.Server({ server });

const documents = new Map();
const cursors = new Map();

wss.on('connection', (ws) => {
  const clientId = Math.random().toString(36).substr(2, 9);
  let currentDoc = null;
  let username = null;
  let color = null;

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data);
      
      switch (msg.type) {
        case 'join':
          currentDoc = msg.docId;
          username = msg.username;
          color = msg.color || `hsl(${Math.random() * 360}, 70%, 50%)`;
          
          if (!documents.has(currentDoc)) {
            documents.set(currentDoc, { content: '', clients: new Set() });
          }
          documents.get(currentDoc).clients.add(ws);
          
          ws.send(JSON.stringify({
            type: 'init',
            content: documents.get(currentDoc).content,
            clientId,
            color
          }));
          
          broadcast(currentDoc, {
            type: 'userJoined',
            clientId,
            username,
            color
          }, ws);
          break;
          
        case 'codeChange':
          if (currentDoc && documents.has(currentDoc)) {
            documents.get(currentDoc).content = msg.content;
            broadcast(currentDoc, {
              type: 'codeUpdate',
              content: msg.content,
              clientId
            }, ws);
          }
          break;
          
        case 'cursorMove':
          if (currentDoc) {
            broadcast(currentDoc, {
              type: 'cursorUpdate',
              clientId,
              username,
              color,
              position: msg.position,
              selection: msg.selection
            }, ws);
          }
          break;
          
        case 'selection':
          if (currentDoc) {
            broadcast(currentDoc, {
              type: 'selectionUpdate',
              clientId,
              username,
              color,
              ranges: msg.ranges
            }, ws);
          }
          break;
      }
    } catch (err) {
      console.error('Error:', err);
    }
  });

  ws.on('close', () => {
    if (currentDoc && documents.has(currentDoc)) {
      documents.get(currentDoc).clients.delete(ws);
      broadcast(currentDoc, {
        type: 'userLeft',
        clientId
      });
    }
  });
});

function broadcast(docId, message, exclude = null) {
  if (!documents.has(docId)) return;
  const data = JSON.stringify(message);
  documents.get(docId).clients.forEach(client => {
    if (client !== exclude && client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

const PORT = process.env.PORT || 3002;
server.listen(PORT, () => {
  console.log(`LiveCode running on http://localhost:${PORT}`);
});
