import { io } from 'socket.io-client';

const getSocketUrl = () => {
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return 'http://localhost:3000';
};

export const socket = io(getSocketUrl(), {
  auth: {
    token: typeof localStorage !== 'undefined' ? (localStorage.getItem('token') || '') : '',
    nombreEstacion: typeof localStorage !== 'undefined' ? (localStorage.getItem('nombreEstacion') || '') : ''
  },
  transports: ['websocket', 'polling'],
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 2000
});

export const actualizarAuthSocket = (token, nombreEstacion) => {
  if (socket) {
    socket.auth = {
      token: token ?? (typeof localStorage !== 'undefined' ? localStorage.getItem('token') || '' : ''),
      nombreEstacion: nombreEstacion ?? (typeof localStorage !== 'undefined' ? localStorage.getItem('nombreEstacion') || '' : '')
    };
    if (socket.connected) {
      socket.disconnect().connect();
    }
  }
};

export default socket;
