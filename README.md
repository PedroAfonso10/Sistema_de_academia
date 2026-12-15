<div align="center">

# Sistema de Academia

**Aplicação web para gestão de alunos, funcionários, planos, contratos e mensalidades,<br>desenvolvida como projeto acadêmico da disciplina de Programação Orientada a Objetos (POO).**

<p>
  <img alt="Java 21" src="https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&style=for-the-badge&logoColor=white">
  <img alt="Spring Boot 4.1.2" src="https://img.shields.io/badge/Spring%20Boot-4.1.2-6DB33F?logo=springboot&style=for-the-badge&logoColor=white">
  <img alt="PostgreSQL 16" src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&style=for-the-badge&logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-puro-F7DF1E?logo=javascript&style=for-the-badge&logoColor=black">
  <img alt="JWT" src="https://img.shields.io/badge/Auth-JWT-000000?logo=jsonwebtokens&style=for-the-badge&logoColor=white">
</p>

[Objetivos](#objetivos) •
[Funcionalidades](#funcionalidades) •
[Documentação Técnica e Endpoints](#documentação-técnica-e-endpoints) •
[Limitações](#limitações-conhecidas) •
[Autores](#autores)

</div>

---

## Visão geral

O **Sistema de Academia** é um projeto acadêmico desenvolvido para a disciplina de **Programação Orientada a Objetos (POO)**. A aplicação modela o ciclo completo de operação de uma academia: o administrador organiza o catálogo de modalidades e planos, o aluno realiza seu cadastro (ou é cadastrado pela equipe), assina um plano por meio de um contrato e tem suas mensalidades registradas conforme a forma de pagamento escolhida.

```mermaid
flowchart LR
    A[Modalidades] --> B[Planos]
    B --> D[Contrato]
    C[Aluno] --> D
    D --> E[Mensalidades]
```

> [!NOTE]
> Este documento apresenta a **visão geral, objetivos e regras do projeto**. Toda a documentação técnica (configuração, execução local, arquitetura detalhada e testes) está nos READMEs específicos de cada módulo.

## Sumário

- [Objetivos](#objetivos)
- [Funcionalidades](#funcionalidades)
- [Regras de negócio](#regras-de-negócio)
- [Documentação técnica e endpoints](#documentação-técnica-e-endpoints)
- [Limitações conhecidas](#limitações-conhecidas)
- [Próximos passos](#próximos-passos)
- [Autores](#autores)

---

## Objetivos

- Aplicar os conceitos de **Programação Orientada a Objetos** (encapsulamento, herança, composição, abstração e separação de responsabilidades) em um domínio real de negócio.
- Seguir o padrão arquitetural **MVC (Model-View-Controller)** adaptado para **múltiplas camadas** — isolando controladores, regras de negócio (services), persistência (repositories), transferência de dados (DTOs/mappers) no backend e camadas de infraestrutura, domínio, serviços e apresentação no frontend.
- Implementar **dois padrões de projeto** essenciais na arquitetura:
  - **Factory:** centraliza a criação de objetos complexos ou instâncias específicas, encapsulando a lógica de instanciação e reduzindo o acoplamento entre os módulos.
  - **Strategy:** encapsula diferentes variações de algoritmos ou regras de negócio (como cálculos e validações específicas) em estratégias intercambiáveis, permitindo alterar comportamentos sem modificar o código cliente.
- Estruturar uma aplicação completa com comunicação via API REST e autenticação baseada em papéis (`ALUNO`, `FUNCIONARIO` e `ADMIN`).
- Garantir a integridade das regras de negócio no domínio (unicidade de CPF/e-mail, exclusão lógica, contrato ativo único por aluno e controle mensal de pagamentos).

---

## Funcionalidades

| Papel | O que faz |
|---|---|
| **Aluno** | Faz autocadastro, consulta planos e modalidades, contrata e cancela planos, acompanha contratos e registra pagamentos, além de atualizar seus dados e senha |
| **Funcionário** (`FUNCIONARIO`) | Cadastra e atende alunos, cria e cancela contratos, registra pagamentos e consulta o catálogo |
| **Administrador** (`ADMIN`) | Tem as permissões do funcionário e ainda gerencia funcionários, modalidades e planos |

---

## Regras de negócio

- CPF e e-mail são únicos entre alunos e funcionários.
- A exclusão de pessoas é lógica: quem é desativado deixa de acessar o sistema, mas permanece registrado no histórico.
- Um plano precisa de ao menos uma modalidade ativa no momento da criação.
- Cada aluno pode ter um único contrato `ATIVO` por vez.
- O contrato guarda o valor mensal do plano vigente no momento da assinatura.
- É permitido apenas um pagamento por contrato em cada mês-calendário.

| Forma de pagamento | Ajuste sobre o valor mensal |
|---|---|
| `PIX` | 5% de desconto |
| `CARTAO` | 2,5% de acréscimo |
| `BOLETO` e `DINHEIRO` | Sem ajuste |

---

## Documentação técnica e endpoints

Toda a parte técnica (configuração de ambiente, execução local, arquitetura em camadas, modelo de dados e detalhes de integração) está organizada nos documentos específicos:

| Documento | Conteúdo |
|---|---|
| [README do backend](backend/academia/README.md) | Arquitetura da API, modelo de dados, matriz de permissões, variáveis de ambiente, execução e testes |
| [README do frontend](frontend/README.md) | Arquitetura em camadas, telas, integração com a API, padrões de código e como servir localmente |
| [Swagger UI (Endpoints da API)](http://localhost:8080/swagger-ui.html) | Documentação interativa com todas as rotas, parâmetros, requisições e respostas (com a API em execução) |

---

## Limitações conhecidas

- Não há gateway de pagamento: o pagamento é apenas registrado no sistema.
- Um aluno pode registrar, pela API, o pagamento do próprio contrato sem confirmação da equipe.
- Não há recuperação de senha, renovação ou revogação de tokens JWT.
- As listagens não possuem paginação.
- Há somente um teste automatizado de inicialização da aplicação no backend e nenhum pipeline de CI.
- A configuração atual é voltada ao desenvolvimento, com logs detalhados de SQL e segurança.

Os detalhes técnicos de cada camada estão listados nos READMEs do [backend](backend/academia/README.md#6-limitações-conhecidas-e-escopo-atual) e do [frontend](frontend/README.md#limitações-conhecidas).

---

## Próximos passos

1. Criar testes automatizados de regras de negócio, segurança e integração.
2. Restringir ou exigir confirmação da equipe para pagamentos registrados por alunos.
3. Padronizar as respostas de erro, incluindo falhas de validação.
4. Adicionar `Dockerfile`, pipeline de CI e perfis separados de desenvolvimento e produção.

---

## Autores

- **[Pedro Afonso](https://github.com/PedroAfonso10)**
- **Wagner Batista**
- **Iarley Daniel**

<div align="center">

[⬆ Voltar ao topo](#sistema-de-academia)

</div>
