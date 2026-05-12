 # JBC - Controle Financeiro

Sistema Desktop desenvolvido para gestão de fluxo de caixa, focado em simplicidade e eficiência para rotinas contábeis.

## Sobre o Projeto
Este software foi criado para suprir uma necessidade real de organização financeira. Ele permite o registro de entradas e saídas, oferecendo uma visão clara da saúde financeira em um ambiente desktop seguro e offline.

O projeto representou um desafio prático que envolveu desde a estruturação do banco de dados até o empacotamento (build) para uso em ambiente de produção Windows.

## Tecnologias Utilizadas
* **Electron** - Framework para criação de aplicações desktop com tecnologias web.
* **Node.js** - Ambiente de execução JavaScript.
* **SQLite** - Banco de dados relacional leve e embutido.
* **Tailwind CSS** - Framework de estilização para interface.

## Diferenciais Técnicos
* **Persistência de Dados Local:** Utilização de SQLite para garantir que os dados permaneçam armazenados com segurança no hardware do usuário.
* **Arquitetura Desktop:** Implementação de comunicação entre processos (IPC) para maior segurança e estabilidade.
* **Build Otimizado:** Configuração via Electron Forge para geração de executáveis Windows.

## Desafios Superados (Aprendizados)
Durante o desenvolvimento e a implementação, foram solucionados problemas críticos de ambiente que contribuíram para a evolução técnica do projeto:
* **Segurança do Windows:** Ajuste de permissões e tratamento do Smart App Control para execução de softwares em ambientes corporativos.
* **Gestão de Recursos:** Otimização do processo de instalação para dispositivos com limitações de hardware (espaço em disco).
* **Distribuição Portable:** Implementação de versões portáveis para facilitar o uso sem necessidade de processos de instalação complexos.

## Autor
**Juan Gonçalves Costa**
Estudante de Análise e Desenvolvimento de Sistemas (ADS).
