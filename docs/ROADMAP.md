# Roadmap da Clara

Português · [English](ROADMAP.en.md)

A primeira versão concentra-se em manutenção de Windows, resolução de problemas, armazenamento e reinstalação de aplicações. Os fluxos principais e o redesign estão feitos. Falta validá-los em mais PCs.

## 1. Aplicações e diagnóstico inicial

- [x] Reunir inventário, seleção de aplicações, perfil portátil e instalação revista via WinGet.
- [x] Rever pastas locais de aplicações e encaminhar desinstalações para o Windows.
- [x] Investigar sintomas usando eventos recentes, inventário de dispositivos e medição manual de abertura.
- [x] Propor correspondências por nome quando existe um pacote reconhecido pelo WinGet, com confirmação explícita.
- [ ] Validar perfil, importação de planos antigos e reinstalação num Windows limpo.

## 2. Continuidade, limpeza e avaliação do PC

- [x] Recuperar o último lote WinGet ao reabrir e exigir revisão do inventário após interrupção.
- [x] Adicionar observação opcional com cobertura por aplicação, retenção de 90 dias e filtro de candidatas a rever.
- [ ] Validar a descoberta de candidatas com uma semana de utilização real e ajustar a cobertura se necessário.
- [x] Rever temporários do utilizador e reciclar uma seleção com confirmação do Windows.
- [x] Limpar por categoria com regras próprias, ficheiros grandes e repetidos, e atualizações por WinGet.
- [x] Desinstalar apps com procura de restos, e limpar o próprio Windows com permissão de administrador.
- [ ] Validar uma limpeza e a recuperação na Reciclagem reais.
- [x] Acrescentar perfis de otimização com alterações explícitas, confirmação e reversão onde suportada.
- [x] Mostrar instalações registadas pelo Windows junto da evidência de falhas de dispositivos.
- [x] Consultar ofertas de drivers no Windows Update, encaminhar para instalação no Windows e comparar leituras após uma alteração.
- [ ] Verificar o percurso antes e depois com um dispositivo e uma atualização reais.

## 3. Assistente e distribuição

- [x] Preparar, rever e guardar relatórios para partilhar com o Codex a partir do Diagnóstico e Drivers.
- [x] Widget, ícone junto ao relógio, verificação semanal e atualização da própria Clara.
- [ ] Assinar o instalador.
- [ ] Ligar um assistente que cite fontes oficiais e explique a evidência antes de propor ações.
- [ ] Avaliar instalação assistida de drivers compatíveis e sincronização opcional de perfis.
- [ ] Validar teclado, temas e escala do Windows, instalador e portátil.
