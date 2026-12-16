# Revisão de galeria, chamada privada e compra de créditos

## Implementado no aplicativo
- Modal próprio para opções das fotos: fundo preto, borda dourada, ícones, X, cancelar, definir principal e remover. Foto principal não oferece redefinição de si mesma. Exclusão exige segundo passo de confirmação; ações ficam indisponíveis durante a requisição.
- Mantida a exibição integral das fotos e os controles abaixo da imagem implementados no commit anterior.
- Símbolo de câmera em chamadas privadas agora usa caixa de 18 × 18, igual ao tamanho do símbolo, centralizada no círculo. Antes herdava caixa de 24 × 24 de outro botão.
- Compra valida link HTTPS antes de abrir o navegador e impede iniciar outra compra enquanto há uma solicitação em andamento.
- Erros de configuração de recebimentos, sessão expirada, pacote indisponível e conexão recebem explicação apropriada sem expor detalhes internos da API.

## Pendência externa
O checkout do servidor depende de PAGAMENTOS_HABILITADOS e credenciais/identidade da conta CNPJ no Mercado Pago. Jackson ainda não forneceu esses dados nesta conversa. A cobrança não foi ativada e nenhuma compra real foi realizada. O print com erro genérico, sozinho, não comprova qual configuração falta na VPS; conferir o erro da API ou configuração administrativa antes de ativar.

## Validação
51 testes automatizados, incluindo opções da foto, definição da principal, cancelamento sem exclusão, exclusão somente após confirmação e validação de link/erros de checkout. TypeScript e export Android/web. É necessário novo APK para testar as telas no aparelho. Sem alteração de API ou deploy VPS nesta revisão.
