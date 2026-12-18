# Pendências do projeto-nagoya (para fazer depois)

## Preparação dos Indicadores (área dos Servos)
- Tirar a tela de login do coordenador ("Esta página é só para o coordenador de discurso público. Entre com o seu e-mail e senha.") da Programação dos Indicadores.
- A preparação dos indicadores passa a ser feita direto pelos servos ministeriais, dentro do portal, sem login separado.
- Mostrar na seção dos servos: **Responsável: Amarildo Teixeira** · **Ajudante: Massumi Tanaka**.

## Contas da Congregação (aba nova — anciãos e servos)
- ✅ Feito: os documentos ficam no Firebase protegido (portal/contas — só anciãos e servos logados). Enviar por Gmail ou JW Hub.
- Começa em 2022. Guarda o ano atual + 5 anteriores; em 2028 apaga o 2022 automaticamente (e assim por diante).

## Território x Lista do login
- Hoje: bloquear na Lista do login só impede entrar no portal; o site dos territórios (territorio-global) aberto pelo link direto não confere o login.
- Ao ligar ao Firebase: o território deve conferir o login do portal (bloqueado / acesso negado / apagado por mudança não podem abrir nem marcar).
- Já existe no protótipo: "🗺️ Bloquear território" por nome na Lista do login (esconde Territórios, Mapa e Território dentro do portal; a programação e o local de encontro continuam). Para valer também pelo link direto, precisa da ligação ao Firebase.

## No final: apagar os sites antigos
- O portal ainda usa por dentro: territorio-global (territórios), dispu-8b465 (preparação, indicadores, discurso fora, quadro de anúncios), relatorio-servico (site antigo do relatório).
- Antes de apagar: trazer cada parte para dentro do projeto-nagoya (Firebase novo, protegido pelo login) e testar.
- Ordem: backup de tudo → lançar com aprovação e passar os 3 links novos → pedir para apagarem os ícones antigos → algumas semanas com os dois → apagar relatorio-servico e territorio-global (GitHub) e dispu-8b465 (Firebase).

## Login no Firebase (etapa 1 — feita em 13/12/2026)
- Cada irmão tem conta própria (criada sozinha quando um ancião acrescenta o nome na Lista do login). E-mail/senha da conta saem do ID + número pessoal.
- Lista do login, função (Publicador/Servo/Ancião), bloqueios, superintendentes, senhas e chave mestre ficam no Firebase (portal/...).
- Anciãos que entram pelo portal abrem o Relatório (S-21, S-88) sem "Entrar na nuvem" (regras novas).
- Primeira vez: o dono entra no Relatório com "Entrar na nuvem" e depois em anciaos.html → "Entrar como responsável".
- Antes de lançar: tirar o modo de teste (nomes/números de teste no código e o botão "Entrar direto").
- Feito (13/12): S-21 restaurado no Relatório novo e 61 nomes importados para a Lista do login, com contas.
- ✅ Feito: anúncios, Zoom, Documentos JW, Contas e Limpeza já ficam na nuvem.

## Territórios no projeto novo (15/12/2026)
- Páginas copiadas para projeto-nagoya/territorio/ (Firestore do projeto-nagoya). O site antigo territorio-global não foi mexido.
- Regras do Firestore: firestore-regras.txt (portal_uids espelha a função de cada irmão; territórios só para quem entrou pelo portal).
- Copiar os dados: Anciãos → Sup. de Serviço (Territórios) → "📥 Copiar os territórios do site antigo" (repetir antes de lançar).

## ✅ NO DIA DE LANÇAR (lista para não esquecer)
1. Relatório: no site antigo → Exportar Backup → no portal (Secretário) → Restaurar Backup (traz os relatórios mais recentes).
2. Lista do login: Importar nomes do S-21 de novo (só acrescenta quem faltar).
3. Territórios: Sup. de Serviço (Territórios) → "📥 Copiar os territórios do site antigo" de novo (traz as mudanças feitas no antigo).
4. Discursos / Vida e Ministério: Anciãos → Coordenador de Discurso Público → "📥 Copiar Discurso…" de novo.
4b. Robô da apostila: já grava nos dois projetos (antigo e novo) quando existirem os Secrets ROBO2_EMAIL/ROBO2_SENHA no repositório vida-ministerio. No lançamento: nada a fazer; depois de apagar o site antigo, tirar a parte do dispu-8b465 do enviar_firebase.py.
4c. ✅ Senhas novas criadas (15/12).
5. Tirar o modo de teste (botão "Entrar direto", nomes de teste).
6. Passar os 3 links e os números pessoais aos irmãos; pedir para apagarem os ícones antigos.
7. Depois de algumas semanas: apagar os sites antigos.
Até lá: o trabalho de verdade continua nos sites antigos; o projeto novo é só para testar.

## Discurso Público / Vida e Ministério / Anúncios Gerais / Indicadores no projeto novo (15/12/2026)
- Páginas copiadas para projeto-nagoya/discursos/ (Firestore do projeto-nagoya). O site antigo dispu-8b465 não foi mexido.
- Só quem entra no portal vê o quadro. Links do S-89 pelo WhatsApp continuam abrindo sem login.
- Preparação (Discurso/VM/Anúncios): só o coordenador escolhido em Anciãos → Coordenador de Discurso Público (troca pede chave mestre).
- Indicadores: servos e anciãos.
- Copiar os dados: Anciãos → Coordenador de Discurso Público → "📥 Copiar Discurso…" (login do coordenador do site antigo). Repetir no dia de lançar.
- FALTA: o robô da apostila (GitHub Actions do repositório vida-ministerio) ainda escreve no site antigo; no lançamento, apontar o robô para o projeto-nagoya ou trazer os temas pela cópia.

## 15/12/2026 (noite)
- Portal: cada aba (Discurso, Vida e Ministério, Anúncios, Indicadores) mostra só a sua parte do quadro.
- Sup. da Escola abre a preparação da Vida e Ministério. Dentro do portal a preparação não pede PIN.
- Limpeza: escolher o dia da semana; botão para colocar a lista da planilha (dez/2026–fev/2027); opção Assembleia de Circuito/Congresso.
- Visita e Contas: enviar também pelo JW Hub (baixa o .zip e abre hub.jw.org) — conferir se o JW Hub aceita .zip.
- Relatório e Assistência: publicador e servo do portal abrem como publicador (corrigido "Conta não autorizada").
- Bloquear território: a página dos territórios confere sozinha (também pelo link direto) e muda na hora.
- Páginas de dentro com número de versão (VERSAO em index.html): trocar a cada atualização grande.

## Dia do lançamento — copiar de novo do sistema velho (decidido 19/12)
1. Territórios: Anciãos → Sup. de Serviço → "📥 Copiar os territórios do site antigo".
2. Discurso / Vida e Ministério / Anúncios Gerais / Indicadores: Anciãos → Coordenador de Discurso Público → "📥 Copiar…".
3. Relatório: backup no Relatório antigo → restaurar no portal (Secretário).
- Não precisa copiar: Lista do login (vem do S-21), Contas, Limpeza, Zoom, Anúncios dos anciãos, Visita; apostila (robô grava nos dois desde 19/12).
- Até lá o trabalho de verdade continua no sistema velho; o portal é só teste.
