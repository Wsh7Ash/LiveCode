const ws = new WebSocket(`ws://${location.host}`);
let clientId = '';
let myColor = '';
let isLocalChange = false;
let remoteCursors = new Map();

const codeArea = document.getElementById('codeArea');

ws.onopen = () => console.log('Connected to LiveCode');

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  
  switch (msg.type) {
    case 'init':
      clientId = msg.clientId;
      myColor = msg.color;
      isLocalChange = true;
      codeArea.value = msg.content || '';
      updateLineNumbers();
      document.getElementById('docInfo').textContent = `Doc: ${document.getElementById('docId').value || 'default'}`;
      break;
      
    case 'codeUpdate':
      if (msg.clientId !== clientId) {
        isLocalChange = true;
        const scrollTop = codeArea.scrollTop;
        const selectionStart = codeArea.selectionStart;
        const selectionEnd = codeArea.selectionEnd;
        codeArea.value = msg.content;
        codeArea.scrollTop = scrollTop;
        codeArea.setSelectionRange(selectionStart, selectionEnd);
      }
      break;
      
    case 'cursorUpdate':
      if (msg.clientId !== clientId) {
        updateRemoteCursor(msg.clientId, msg.username, msg.color, msg.position);
      }
      break;
      
    case 'userJoined':
      addUserBadge(msg.clientId, msg.username, msg.color);
      break;
      
    case 'userLeft':
      removeUserBadge(msg.clientId);
      removeRemoteCursor(msg.clientId);
      break;
  }
};

function join() {
  const username = document.getElementById('username').value.trim() || 'Anonymous';
  const docId = document.getElementById('docId').value.trim() || 'default';
  
  ws.send(JSON.stringify({
    type: 'join',
    username,
    docId
  }));
  
  document.getElementById('login').classList.add('hidden');
  document.getElementById('editor').classList.remove('hidden');
}

codeArea.addEventListener('input', () => {
  if (isLocalChange) {
    isLocalChange = false;
    return;
  }
  
  ws.send(JSON.stringify({
    type: 'codeChange',
    content: codeArea.value
  }));
  
  updateLineNumbers();
});

codeArea.addEventListener('keyup', () => {
  const pos = codeArea.selectionStart;
  ws.send(JSON.stringify({
    type: 'cursorMove',
    position: pos
  }));
});

codeArea.addEventListener('click', () => {
  const pos = codeArea.selectionStart;
  ws.send(JSON.stringify({
    type: 'cursorMove',
    position: pos
  }));
});

function updateLineNumbers() {
  const lines = codeArea.value.split('\n').length;
  const lineNumbers = document.getElementById('lineNumbers');
  lineNumbers.textContent = Array.from({ length: lines }, (_, i) => i + 1).join('\n');
}

function updateRemoteCursor(id, username, color, position) {
  let cursor = remoteCursors.get(id);
  
  if (!cursor) {
    cursor = document.createElement('div');
    cursor.className = 'remote-cursor';
    const label = document.createElement('div');
    label.className = 'remote-cursor-label';
    label.textContent = username;
    cursor.appendChild(label);
    document.getElementById('cursors').appendChild(cursor);
    remoteCursors.set(id, cursor);
  }
  
  cursor.style.background = color;
  cursor.querySelector('.remote-cursor-label').style.background = color;
  
  const coords = getCoordinates(position);
  cursor.style.left = coords.x + 'px';
  cursor.style.top = coords.y + 'px';
}

function removeRemoteCursor(id) {
  const cursor = remoteCursors.get(id);
  if (cursor) {
    cursor.remove();
    remoteCursors.delete(id);
  }
}

function getCoordinates(position) {
  const text = codeArea.value.substring(0, position);
  const lines = text.split('\n');
  const line = lines.length - 1;
  const col = lines[lines.length - 1].length;
  
  const charWidth = 8.4;
  const lineHeight = 20;
  
  return {
    x: col * charWidth,
    y: line * lineHeight + 16
  };
}

function addUserBadge(id, username, color) {
  const badge = document.createElement('div');
  badge.className = 'user-badge';
  badge.id = `user-${id}`;
  badge.innerHTML = `<span class="user-color" style="background:${color}"></span>${username}`;
  document.getElementById('userList').appendChild(badge);
}

function removeUserBadge(id) {
  const badge = document.getElementById(`user-${id}`);
  if (badge) badge.remove();
}

updateLineNumbers();
