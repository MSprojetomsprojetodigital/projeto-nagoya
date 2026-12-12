# Pendências do projeto-nagoya (para fazer depois)

## Preparação dos Indicadores (área dos Servos)
- Tirar a tela de login do coordenador ("Esta página é só para o coordenador de discurso público. Entre com o seu e-mail e senha.") da Programação dos Indicadores.
- A preparação dos indicadores passa a ser feita direto pelos servos ministeriais, dentro do portal, sem login separado.
- Mostrar na seção dos servos: **Responsável: Amarildo Teixeira** · **Ajudante: Massumi Tanaka**.

## Contas da Congregação (aba nova — anciãos e servos)
- Hoje os documentos ficam só no aparelho de quem colocou (teste).
- Antes de colocar documentos de verdade: guardar no Firebase protegido (só anciãos e servos logados podem ver), como o S-21.
- Começa em 2022. Guarda o ano atual + 5 anteriores; em 2028 apaga o 2022 automaticamente (e assim por diante).

## Território x Lista do login
- Hoje: bloquear na Lista do login só impede entrar no portal; o site dos territórios (territorio-global) aberto pelo link direto não confere o login.
- Ao ligar ao Firebase: o território deve conferir o login do portal (bloqueado / acesso negado / apagado por mudança não podem abrir nem marcar).
- Já existe no protótipo: "🗺️ Bloquear território" por nome na Lista do login (esconde Territórios, Mapa e Território dentro do portal; a programação e o local de encontro continuam). Para valer também pelo link direto, precisa da ligação ao Firebase.

## No final: apagar os sites antigos
- O portal ainda usa por dentro: territorio-global (territórios), dispu-8b465 (preparação, indicadores, discurso fora, quadro de anúncios), relatorio-servico (site antigo do relatório).
- Antes de apagar: trazer cada parte para dentro do projeto-nagoya (Firebase novo, protegido pelo login) e testar.
- Ordem: backup de tudo → lançar com aprovação e passar os 3 links novos → pedir para apagarem os ícones antigos → algumas semanas com os dois → apagar relatorio-servico e territorio-global (GitHub) e dispu-8b465 (Firebase).
