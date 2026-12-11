export function checkoutUrl(checkout: { initPoint?: unknown }): string {
  if (typeof checkout?.initPoint !== "string") throw new Error("O serviço de pagamento não retornou um link de compra. Tente novamente.");
  const url = new URL(checkout.initPoint);
  if (url.protocol !== "https:") throw new Error("O link de pagamento recebido é inválido. Tente novamente.");
  return url.href;
}

export function checkoutErrorMessage(error: any): string {
  if (error?.response?.status === 503) return "A compra de créditos ainda está indisponível. A configuração dos recebimentos da empresa precisa ser concluída. Entre em contato com o suporte.";
  if (error?.response?.status === 401) return "Sua sessão expirou. Entre novamente para comprar créditos.";
  if (error?.response?.status === 404) return "Este pacote não está disponível. Atualize a lista e tente novamente.";
  if (error?.response?.status >= 500) return "O serviço de pagamento está indisponível no momento. Tente novamente mais tarde.";
  if (error?.response) return "Não foi possível iniciar esta compra. Atualize a lista e tente novamente.";
  if (error?.code === "ERR_NETWORK" || error?.code === "ECONNABORTED") return "Não foi possível conectar ao pagamento. Confira sua conexão e tente novamente.";
  return error instanceof Error && !(error as any)?.isAxiosError ? error.message : "Não foi possível iniciar a compra. Tente novamente.";
}
