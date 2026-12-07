# Revisão do vídeo de 07/12

- Perfil público recarrega quando o ID da rota muda. Limpa conteúdo anterior, ignora respostas atrasadas e rejeita respostas de outro ID, inclusive após falha de rede.
- Carregamento de detalhes do chat ignora respostas de outra conversa; navegação de perfil exige conversa atual.
- Menu da conversa inclui Bloquear usuário, com confirmação e chamada ao endpoint existente de bloqueios. Sucesso retorna à lista; falha mantém aviso.
- Conteúdo dos filtros/mapa deixa de ser descendente do botão que fecha o modal. Toques fora e botão X continuam fechando.
- Rótulo Qualquer lugar passa a Global; valor de API e regras geográficas preservados.
- Pedido de mais presentes ainda depende de nomes/imagens/preços; nenhum item inventado.

Validação: 48 testes automatizados, incluindo regressão de troca de perfil, resposta atrasada, erro e ID divergente; TypeScript e export Android/web. Gestos no aparelho e bloqueio entre duas contas precisam ser validados após novo APK. Não há deploy VPS nem nova build Expo nesta revisão.
