import { Redirect } from "expo-router";

// Links antigos de compra no celular agora abrem apenas o saldo.
export default function Creditos() {
  return <Redirect href="/carteira" />;
}
