import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
export type DialogAction = { label: string; onPress: () => void; destructive?: boolean };
export function ActionDialog({ visible, title, description, actions, busy = false, onClose }: {
  visible: boolean; title: string; description?: string; actions: DialogAction[]; busy?: boolean; onClose: () => void;
}) {
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={() => !busy && onClose()}>
    <View style={s.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={() => !busy && onClose()} accessibilityLabel="Fechar diálogo" />
      <View style={s.dialog} accessibilityViewIsModal>
        <View style={s.header}><Text style={s.title}>{title}</Text><Pressable disabled={busy} onPress={onClose} accessibilityRole="button" accessibilityLabel="Fechar" style={s.close}><Text style={s.x}>×</Text></Pressable></View>
        {!!description && <Text style={s.description}>{description}</Text>}
        {actions.map(action => <Pressable accessibilityRole="button" key={action.label} disabled={busy} onPress={action.onPress} style={s.action}><Text style={[s.label, action.destructive && s.destructive]}>{action.label}</Text></Pressable>)}
        {busy && <ActivityIndicator color="#E7B84C" style={s.spinner} accessibilityLabel="Processando" />}
      </View>
    </View>
  </Modal>;
}
const s = StyleSheet.create({
  backdrop:{flex:1,backgroundColor:'rgba(0,0,0,0.75)',justifyContent:'center',alignItems:'center',padding:20},
  dialog:{width:'100%',maxWidth:440,borderRadius:24,borderWidth:1,borderColor:'#E7B84C',backgroundColor:'#0C0B0A',paddingHorizontal:18},
  header:{flexDirection:'row',alignItems:'center',minHeight:72,borderBottomWidth:1,borderBottomColor:'#A90722'},
  title:{flex:1,color:'#FFF',fontSize:21,fontWeight:'700'},close:{width:44,height:44,alignItems:'center',justifyContent:'center'},x:{fontSize:34,color:'#FFF'},
  description:{color:'#CCC',fontSize:16,lineHeight:23,paddingVertical:16},action:{minHeight:58,justifyContent:'center',paddingVertical:14,borderTopWidth:1,borderTopColor:'rgba(231,184,76,0.2)'},
  label:{fontSize:17,color:'#FFF'},destructive:{color:'#FF4661'},spinner:{marginVertical:14},
});
