export function validCreditAmount(value: string, balance: number) {
  return /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) <= balance;
}
export function transferContacts(rows: any[]): {id:string;nome:string}[] {
  const contacts=new Map<string,{id:string;nome:string}>();
  for(const row of rows){
    const user=row.outro; const id=String(row.outroUsuarioId || user?.id || '');
    if(!id)continue;
    contacts.set(id,{id,nome:user?.perfil?.nome || user?.nome || 'Usuário'});
  }
  return [...contacts.values()].sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
}
