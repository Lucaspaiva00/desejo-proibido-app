import { Image, Modal, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState } from "react";

export function PhotoViewer({ uri, close }: {uri: string; close: () => void}) {
  const [failed, setFailed] = useState(false);
  return <Modal visible animationType="fade" onRequestClose={close}>
    <SafeAreaView style={{flex:1, backgroundColor:"#090807"}}>
      <Pressable accessibilityRole="button" accessibilityLabel="Fechar foto" onPress={close}
        style={{alignSelf:"flex-end", paddingHorizontal:22, paddingVertical:10}}>
        <Text style={{color:"#E8BC58",fontSize:32}}>×</Text>
      </Pressable>
      <View style={{flex:1,justifyContent:"center"}}>
        {failed ? <Text style={{color:"white",textAlign:"center"}}>Não foi possível carregar a foto.</Text> :
          <Image accessibilityLabel="Foto ampliada" resizeMode="contain" style={{flex:1}} source={{uri}} onError={()=>setFailed(true)} />}
      </View>
    </SafeAreaView>
  </Modal>;
}
