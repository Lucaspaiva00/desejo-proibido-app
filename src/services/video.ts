import { api } from './api';
import { authHeaders } from './http';
async function request(method: 'get' | 'post', path: string, body?: unknown) {
  const headers = await authHeaders();
  const { data } = method === 'get' ? await api.get(path, { headers }) : await api.post(path, body || {}, { headers });
  return data;
}
export const videoApi = {
  start: (conversaId: string) => request('post', '/ligacoes/video/iniciar', { conversaId }),
  accept: (id: string) => request('post', `/ligacoes/video/${id}/aceitar`),
  reject: (id: string) => request('post', `/ligacoes/video/${id}/recusar`),
  end: (id: string) => request('post', `/ligacoes/video/${id}/finalizar`),
  status: (id: string) => request('get', `/ligacoes/video/${id}/status`),
  incoming: () => request('get', '/ligacoes/video/pendentes'),
  ice: () => request('get', '/conversas/ice-servers'),
};

export async function getCallSocket() {
  const { getRealtimeSocket } = await import('./liveSocket');
  const socket = await getRealtimeSocket();
  if (socket.connected) return socket;
  await new Promise<void>((resolve, reject) => {
    const cleanup = () => { clearTimeout(timer); socket.off('connect', connected); socket.off('connect_error', failed); };
    const connected = () => { cleanup(); resolve(); };
    const failed = () => { cleanup(); reject(new Error('Não foi possível conectar ao servidor de chamadas.')); };
    const timer = setTimeout(failed, 12000);
    socket.once('connect', connected); socket.once('connect_error', failed);
  });
  return socket;
}
