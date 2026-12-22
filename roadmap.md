# SolarFlow CRM
- [x] Estrutura, visual e dashboard
- [x] Leads, pipeline, perfil e fatura demonstrativa com consentimento
- [x] Inbox demonstrativo e coach de objeções baseado em regras
- [x] Radar e agenda demonstrativos
- [x] Propostas PDF, kits, equipe e precificação de demonstração
- [x] Estrutura do banco protegido e perfis pessoais
- [x] Verificação de telas no computador e celular, testes e lint
- [x] Leitura real de faturas com IA, revisão dos dados e uso na proposta
- [x] Posicionamento e rotação individual dos módulos sobre o telhado, com verificação no computador e celular
- [x] Editor técnico de telhado: seleção múltipla, coordenadas, grade, alinhamento, régua e histórico
- [x] Editor de propostas em oito páginas, com todos os textos, números e fotos editáveis
- [x] Modelos reutilizáveis, criação a partir do lead e PDF das oito páginas
- [x] Personalização de fonte, cores e formato por modelo, refletida na prévia e no PDF
- [x] Verificar edição, gráficos, upload de fotos, modelos e PDF no computador e celular

## Montagem de layout automática
- [x] Desenho métrico, divisão das águas e preenchimento com edição individual
- [x] Visualização 3D e imagens na página de engenharia e PDF
- [x] Salvamento, reabertura e duplicação privados no Lovable Cloud, com conta conectada
- [ ] Verificação de salvar/reabrir/duplicar com conta real: aguarda conexão do usuário; a criação de conta temporária para o teste não foi autorizada
- [x] Verificação no computador e celular, regras, lint e atualização de pacotes

## Ainda não entregue para uso real
- Persistência comercial completa: o CRM continua demonstrativo; apenas layouts têm salvamento privado com conta conectada.
- Coach de objeções com IA generativa: as sugestões atuais continuam baseadas em regras.
- Integrações Evolution API, Google Calendar e imagem de satélite: dependem das contas e credenciais da empresa.
- Modelos e propostas editáveis são persistidos no navegador; a sincronização entre dispositivos depende da persistência comercial.
- Regras reais de desconto e visibilidade: controles atuais são de demonstração.

## Redesenho do Designer de Telhado
- [x] Tela limpa com topo, ferramentas e resumo flutuante
- [x] Desenho, preenchimento por arraste, obstáculos e desfazer
- [x] Testes das regras e da tela, lint e verificação
- [x] Satélite Esri mantido por escolha do usuário após recusar a conexão Google Maps
- [x] Designer único: substitui o editor antigo na proposta do lead, abre no endereço do cliente e tem entrada no menu

## Rotação, módulos e irradiância
- [x] Rotação do mapa pelo cursor em 360°
- [x] Potências 580/600/620/630/700 W com dimensões identificadas
- [x] Preenchimento geométrico automático do telhado
- [ ] Irradiância real por água: não realizada porque o usuário recusou enviar coordenadas ao PVGIS; depende de fonte de dados autorizada. Não simular sombras locais.
- [x] Testes das regras, tela e lint

## Demarcações independentes
- [x] Preenchimento até o contorno, sem ultrapassar as áreas ou obstáculos
- [x] Várias áreas sem perder desenhos e placas, com desfazer e imagens completas
- [x] Testes das regras e do Designer, lint e verificação

## Adequações do dimensionamento
- [x] Quantidade automática pela fatura e quantidade manual no Designer
- [x] Área demarcada em m² e bússola geográfica visual
- [x] Testes das regras, fluxo com fatura fictícia, tela, proposta/PDF e lint

## Troca do mapa e acabamento das placas
- [ ] Substituir Esri no Designer e nas capturas por Google Maps satélite
- [ ] Placas com grade 6 × 24, vidro escuro, alumínio e sombra
- [ ] Testes, lint e verificação dos estados sem conexão
- [ ] Conectar Google Maps: aguarda configuração do usuário após recusa do cartão
