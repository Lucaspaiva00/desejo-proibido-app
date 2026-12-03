import { io, Socket } from "socket.io-client";
import { obterToken } from "../storage/auth";
const SOCKET_ORIGIN = process.env.EXPO_PUBLIC_SOCKET_URL || "https://desejoproibido.app";
let socketPromise: Promise<Socket> | null = null;
let socketToken: string | null = null;
export async function getRealtimeSocket(): Promise<Socket> {
  const token = await obterToken();
  if (!token) { await resetRealtimeSocket(); throw new Error("Sessão expirada"); }
  if (socketPromise && socketToken === token) return socketPromise;
  const previous = socketPromise;
  socketToken = token;
  const next = (async () => {
    if (previous) (await previous.catch(() => null))?.disconnect();
    return io(SOCKET_ORIGIN, {
      path: "/api/socket.io", transports: ["websocket"], reconnection: true,
      reconnectionAttempts: Infinity, reconnectionDelay: 800, timeout: 12000, auth: { token },
    });
  })();
  socketPromise = next;
  try { return await next; }
  catch (error) { if (socketPromise === next) { socketPromise = null; socketToken = null; } throw error; }
}
export async function resetRealtimeSocket() {
  const previous = socketPromise;
  socketPromise = null; socketToken = null;
  if (previous) (await previous.catch(() => null))?.disconnect();
}
