# Roadmap da Clara

A primeira versão para distribuição depende de um percurso completo de proteção e recuperação num Windows x64, com ficheiros de teste e dois discos físicos.

## 1. Proteção e recuperação

- [x] Encaminhar cada pedido de cancelamento do Pulse para a operação apresentada.
- [ ] Distinguir cópia registada, destino acessível e conteúdo verificado novamente pelo manifesto.
- [ ] Exercitar cópia, cancelamento e recuperação com ficheiros descartáveis, incluindo disco removido e mudança de letra.
- [ ] Documentar o resultado de ponta a ponta e os limites de uma origem alterada durante a cópia.

## 2. Continuidade e diagnóstico

- [ ] Recuperar o estado de uma fila WinGet depois de fechar ou reabrir a aplicação.
- [ ] Distinguir histórico vazio de histórico ilegível e preservar a informação recuperável.
- [ ] Rever os percursos principais em Windows com escala de 100%, 125% e 150%, teclado e temas claro e escuro.

## 3. Distribuição

- [ ] Validar instalador e portátil num Windows limpo, incluindo atualização e desinstalação.
- [ ] Gerar os binários a partir da revisão candidata e guardar os hashes SHA-256.
- [ ] Decidir a assinatura e preparar as notas da primeira release.
