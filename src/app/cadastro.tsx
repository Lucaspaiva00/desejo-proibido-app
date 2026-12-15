import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { DP_SERIF, Eyebrow, GoldButton, LuxuryBackground, LuxuryBrand } from "../components/ui/dp-luxury";
import { DP } from "../constants/dp-theme";
import { api } from "../services/api";
import { removerToken } from "../storage/auth";

function abrirDocumento(nome: "termos" | "privacidade") {
  Linking.openURL(`https://desejoproibido.app/${nome}.html`).catch(() =>
    Alert.alert("Não foi possível abrir o documento", "Confira sua conexão e tente novamente.")
  );
}

export default function Cadastro() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [senha2, setSenha2] = useState("");
  const [aceitouTermos, setAceitouTermos] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erroCadastro, setErroCadastro] = useState("");

  async function cadastrar() {
    const mail = email.trim().toLowerCase();
    setErroCadastro("");

    if (!mail) return Alert.alert("Atenção", "Informe seu e-mail.");
    if (senha.length < 6) return Alert.alert("Atenção", "A senha deve ter pelo menos 6 caracteres.");
    if (senha !== senha2) return Alert.alert("Atenção", "As senhas não conferem.");
    if (!aceitouTermos) return Alert.alert("Atenção", "Confirme que tem 18 anos ou mais e aceita os Termos e a Política de Privacidade.");

    try {
      setLoading(true);
      const { data } = await api.post("/auth/registrar", {
        email: mail,
        senha,
        aceitouTermos: true,
      });

      await removerToken();

      const concluirCadastro = () => {
        router.replace("/");
      };

      if (Platform.OS === "web") {
        concluirCadastro();
        return;
      }

      Alert.alert(
        "Conta criada",
        "Seu cadastro foi concluído com sucesso. Entre com seu e-mail e senha para continuar.",
        [{ text: "Ir para o login", onPress: concluirCadastro }]
      );
    } catch (error: any) {
      const status = Number(error?.response?.status || 0);
      const mensagemApi =
        error?.response?.data?.erro ||
        error?.response?.data?.detalhe ||
        "Tente novamente em instantes.";

      const mensagem = status === 409
        ? "Este e-mail já está cadastrado. Entre na sua conta ou recupere a senha."
        : mensagemApi;

      setErroCadastro(mensagem);

      if (Platform.OS !== "web") {
        Alert.alert("Não foi possível cadastrar", mensagem);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.root}>
      <LuxuryBackground />
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
          >
            <LuxuryBrand centered tagline />

            <View style={styles.hero}>
              <Eyebrow>CRIAR PERFIL</Eyebrow>
              <Text style={styles.heroTitle}>
                Comece o seu{"\n"}
                <Text style={styles.heroGold}>momento em segredo.</Text>
              </Text>
              <Text style={styles.heroText}>Seu acesso é privado e leva menos de um minuto.</Text>
            </View>

            <View style={styles.form}>
              <Text style={styles.label}>E-mail</Text>
              <View style={styles.inputWrap}>
                <Text style={styles.inputIcon}>✉</Text>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  placeholder="voce@exemplo.com"
                  placeholderTextColor="#716D6A"
                  style={styles.input}
                />
              </View>

              <Text style={styles.label}>Senha</Text>
              <View style={styles.inputWrap}>
                <Text style={styles.inputIcon}>◇</Text>
                <TextInput
                  value={senha}
                  onChangeText={setSenha}
                  secureTextEntry={!mostrarSenha}
                  placeholder="Mínimo 6 caracteres"
                  placeholderTextColor="#716D6A"
                  style={styles.input}
                />
                <Pressable onPress={() => setMostrarSenha((value) => !value)} hitSlop={8}>
                  <Text style={styles.eye}>{mostrarSenha ? "◉" : "⊘"}</Text>
                </Pressable>
              </View>

              <Text style={styles.label}>Confirmar senha</Text>
              <View style={styles.inputWrap}>
                <Text style={styles.inputIcon}>◇</Text>
                <TextInput
                  value={senha2}
                  onChangeText={setSenha2}
                  secureTextEntry={!mostrarSenha}
                  placeholder="Repita a senha"
                  placeholderTextColor="#716D6A"
                  style={styles.input}
                />
              </View>

              <View style={styles.terms}>
                <Pressable accessibilityRole="checkbox" accessibilityLabel="Confirmar maioridade e aceitar termos e política"
                  accessibilityState={{ checked: aceitouTermos }} hitSlop={8}
                  onPress={() => setAceitouTermos(value => !value)}
                  style={[styles.checkbox, aceitouTermos && styles.checkboxActive]}>
                  <Text style={styles.check}>{aceitouTermos ? "✓" : ""}</Text>
                </Pressable>
                <Text style={styles.termsText}>
                  Tenho 18 anos ou mais e aceito os <Text accessibilityRole="link" style={styles.termsLink} onPress={() => abrirDocumento("termos")}>Termos de Uso</Text> e a <Text accessibilityRole="link" style={styles.termsLink} onPress={() => abrirDocumento("privacidade")}>Política de Privacidade</Text>.
                </Text>
              </View>

              {erroCadastro ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorTitle}>Não foi possível criar a conta</Text>
                  <Text style={styles.errorText}>{erroCadastro}</Text>
                  {erroCadastro.includes("já está cadastrado") ? (
                    <View style={styles.errorActions}>
                      <Pressable onPress={() => router.replace("/")} style={styles.errorAction}>
                        <Text style={styles.errorActionText}>Entrar</Text>
                      </Pressable>
                      <Pressable onPress={() => router.push("/recuperar-senha")} style={styles.errorAction}>
                        <Text style={styles.errorActionText}>Recuperar senha</Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              ) : null}

              <GoldButton title={loading ? "Criando conta..." : "Criar perfil"} onPress={cadastrar} disabled={loading} red />

              <Pressable onPress={() => router.replace("/")} style={styles.loginLink}>
                <Text style={styles.loginMuted}>Já tem uma conta?</Text>
                <Text style={styles.loginAccent}> Entrar</Text>
              </Pressable>
            </View>

            <View style={styles.footerRow}>
              <View style={styles.footerLine} />
              <Text style={styles.footer}>Ambiente privado +18</Text>
              <View style={styles.footerLine} />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  safe: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 28, paddingTop: 24, paddingBottom: 34 },
  hero: { marginTop: 48, marginBottom: 34 },
  heroTitle: { color: "#FFFDFC", fontFamily: DP_SERIF, fontSize: 38, lineHeight: 42, fontWeight: "700", marginTop: 18, letterSpacing: -0.9 },
  heroGold: { color: "#F1D17F" },
  heroText: { color: "#A9A09B", fontSize: 13, lineHeight: 19, marginTop: 10 },
  form: { gap: 0 },
  label: { color: "#F0D486", fontFamily: DP_SERIF, fontSize: 16, fontWeight: "700", marginBottom: 7, marginTop: 13 },
  inputWrap: { height: 61, borderRadius: 15, borderWidth: 1, borderColor: "rgba(233,185,73,0.72)", backgroundColor: "rgba(5,5,5,0.78)", flexDirection: "row", alignItems: "center", paddingHorizontal: 16 },
  inputIcon: { color: "#E8CD83", fontSize: 19, width: 30 },
  input: { flex: 1, color: "#FFF", fontSize: 14, paddingVertical: 0 },
  eye: { color: "#C49D55", fontSize: 19, paddingLeft: 10 },
  terms: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginVertical: 22 },
  errorBox: {
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(255,74,94,0.58)",
    backgroundColor: "rgba(111,0,14,0.34)",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  errorTitle: { color: "#FF7D8D", fontSize: 12, fontWeight: "900", marginBottom: 4 },
  errorText: { color: "#F3D9DC", fontSize: 11, lineHeight: 16 },
  errorActions: { flexDirection: "row", gap: 8, marginTop: 11 },
  errorAction: {
    minHeight: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: "rgba(241,201,93,0.42)",
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.24)",
  },
  errorActionText: { color: "#F1CD70", fontSize: 10, fontWeight: "800" },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: "#D3B45F", backgroundColor: "#070707", alignItems: "center", justifyContent: "center", marginTop: 1 },
  checkboxActive: { backgroundColor: "#9E071A", borderColor: "#F1C95D" },
  check: { color: "#FFF", fontSize: 13, fontWeight: "900" },
  termsText: { flex: 1, color: "#AFA7A2", fontSize: 11, lineHeight: 17 },
  termsLink: { color: "#F1CD70", fontWeight: "800" },
  loginLink: { flexDirection: "row", justifyContent: "center", alignItems: "center", paddingVertical: 20 },
  loginMuted: { color: "#C9C1BC", fontSize: 12 },
  loginAccent: { color: DP.colors.primary, fontSize: 12, fontWeight: "800" },
  footerRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, marginTop: 18 },
  footerLine: { width: 50, height: 1, backgroundColor: "rgba(233,185,73,0.52)" },
  footer: { color: "#9C8D77", fontSize: 10, fontWeight: "700", letterSpacing: 0.6 },
});
