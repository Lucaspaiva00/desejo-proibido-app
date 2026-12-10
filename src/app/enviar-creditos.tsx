import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AppHeader, LuxuryScreen } from '../components/ui/dp-luxury';
import { ActionDialog } from '../components/ui/action-dialog';
import { DPBottomNav } from '../components/ui/dp-bottom-nav';
import { listarConversas } from '../services/chat';
import { buscarCurtidos, buscarMatches } from '../services/matches';
import { obterCarteira, presentearCreditos } from '../services/carteira';
import { transferContacts, validCreditAmount } from '../services/credit-transfer';
export default function EnviarCreditos() {
  const [contacts,setContacts]=useState<{id:string;nome:string}[]>([]);
  const [selected,setSelected]=useState<{id:string;nome:string}|null>(null);
  const [query,setQuery]=useState(''), [amount,setAmount]=useState('');
  const [saldo,setSaldo]=useState(0), [loading,setLoading]=useState(true), [error,setError]=useState('');
  const [confirm,setConfirm]=useState(false), [sending,setSending]=useState(false);
  const request=useRef(false);
  async function load() {
    setError('');setLoading(true);
    try {
      const [wallet,...sources]=await Promise.all([obterCarteira(),Promise.allSettled([listarConversas(),buscarMatches(),buscarCurtidos()])]);
      const results=sources[0];
      if(results.every(r=>r.status==='rejected'))throw new Error('Não foi possível carregar seus contatos.');
      setSaldo(Number(wallet?.saldoCreditos || 0));
      setContacts(transferContacts(results.flatMap(r=>r.status==='fulfilled' && Array.isArray(r.value) ? r.value : [])));
    } catch { setError('Não foi possível carregar a carteira e os contatos. Tente novamente.'); }
    finally { setLoading(false); }
  }
  useEffect(()=>{void load();},[]);
  async function send() {
    if(request.current || !selected || !validCreditAmount(amount,saldo))return;
    request.current=true;setSending(true);
    try {
      const result=await presentearCreditos(selected.id,Number(amount));
      setSaldo(Number(result.saldoCreditos));setConfirm(false);setAmount('');
      Alert.alert('Créditos enviados',`Os créditos foram enviados para ${selected.nome}.`);
    } catch(e:any){Alert.alert('Não foi possível enviar',e?.response?.data?.error || 'Confira o saldo e tente novamente.');}
    finally{request.current=false;setSending(false);}
  }
  return <LuxuryScreen><AppHeader /><View style={s.content}>
    <Text style={s.title}>Enviar créditos</Text><Text style={s.text}>Seu saldo: {saldo.toLocaleString('pt-BR')} créditos</Text>
    {loading ? <ActivityIndicator color="#E7B84C" /> : error ? <Pressable onPress={load}><Text style={s.text}>{error}</Text></Pressable> : <>
      <TextInput accessibilityLabel="Buscar contato" placeholder="Buscar em conversas, matches e curtidos" placeholderTextColor="#999" value={query} onChangeText={setQuery} style={s.input} />
      <FlatList data={contacts.filter(c=>c.nome.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))} keyExtractor={c=>c.id}
        renderItem={({item})=><Pressable accessibilityRole="button" accessibilityState={{selected:selected?.id===item.id}} onPress={()=>setSelected(item)} style={[s.contact,selected?.id===item.id && s.selected]}><Text style={s.text}>{item.nome}</Text></Pressable>}
        ListEmptyComponent={<Text style={s.text}>Nenhum contato encontrado. Seus contatos de conversas, matches e curtidos aparecem aqui.</Text>} />
      <Text style={s.text}>{selected ? `Enviar para: ${selected.nome}` : 'Selecione quem receberá os créditos.'}</Text>
      <TextInput accessibilityLabel="Quantidade de créditos" placeholder="Quantidade de créditos" placeholderTextColor="#999" keyboardType="number-pad" value={amount} onChangeText={setAmount} editable={!sending} style={s.input} />
      <Pressable accessibilityRole="button" disabled={!selected || !validCreditAmount(amount,saldo) || sending} onPress={()=>setConfirm(true)} style={[s.button,(!selected || !validCreditAmount(amount,saldo)) && {opacity:0.4}]}><Text style={s.buttonText}>Revisar envio</Text></Pressable>
    </>}
  </View><ActionDialog visible={confirm} title="Confirmar envio" description={`Enviar ${amount} créditos para ${selected?.nome || ''}? O valor será descontado da sua carteira.`} busy={sending} onClose={()=>setConfirm(false)} actions={[{label:'Enviar créditos',onPress:()=>void send()},{label:'Cancelar',onPress:()=>setConfirm(false)}]} /><DPBottomNav /></LuxuryScreen>;
}
const s=StyleSheet.create({content:{flex:1,padding:20,paddingBottom:96,gap:14},title:{color:'#FFF',fontSize:28,fontWeight:'700'},text:{color:'#EEE',fontSize:15},input:{borderWidth:1,borderColor:'#9A7B36',borderRadius:12,color:'#FFF',padding:13},contact:{padding:14,borderRadius:12,borderWidth:1,borderColor:'#333',marginBottom:8},selected:{borderColor:'#E7B84C',backgroundColor:'#211B0D'},button:{padding:16,backgroundColor:'#A9071C',borderRadius:14,alignItems:'center'},buttonText:{color:'#FFF',fontWeight:'700',fontSize:16}});
