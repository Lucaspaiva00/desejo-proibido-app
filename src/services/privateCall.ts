export function isPrivateCallMessage(message: any): boolean {
  if (message?.foiApagada || message?.tipo !== 'SISTEMA') return false;
  if (message.metaJson?.evento === 'CHAMADA_PRIVADA_INICIADA') return true;
  const text = String(message.texto || '').trim();
  return text === 'Chamada privada iniciada' || /^(?:📹\s*)?Iniciou uma ligação de vídeo[.!]?$/iu.test(text);
}
export function chatMessageText(message: any): string {
  return isPrivateCallMessage(message) ? 'Chamada privada iniciada' : message?.textoExibido || message?.texto || '';
}
