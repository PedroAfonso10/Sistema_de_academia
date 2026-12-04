<div align="center">

# Sistema de Academia

**Aplicação web para gestão de alunos, funcionários, planos, contratos e mensalidades,<br>com API REST em Spring Boot e interface em HTML, CSS e JavaScript puro.**

<p>
  <img alt="Java 21" src="https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&style=for-the-badge&logoColor=white">
  <img alt="Spring Boot 4.1.2" src="https://img.shields.io/badge/Spring%20Boot-4.1.2-6DB33F?logo=springboot&style=for-the-badge&logoColor=white">
  <img alt="PostgreSQL 16" src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&style=for-the-badge&logoColor=white">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-puro-F7DF1E?logo=javascript&style=for-the-badge&logoColor=black">
  <img alt="JWT" src="https://img.shields.io/badge/Auth-JWT-000000?logo=jsonwebtokens&style=for-the-badge&logoColor=white">
</p>

[Início rápido](#início-rápido) •
[Backend](backend/academia/README.md) •
[Frontend](frontend/README.md) •
[Limitações](#limitações-conhecidas)

</div>

---

## Visão geral

O sistema cobre o ciclo principal de uma academia: o administrador monta o catálogo, o aluno é cadastrado, assina um plano e tem suas mensalidades registradas. Trata-se de um projeto acadêmico.

```mermaid
flowchart LR
    A[Modalidades] --> B[Planos]
    B --> D[Contrato]
    C[Aluno] --> D
    D --> E[Mensalidades]
```

## Sumário

- [Funcionalidades](#funcionalidades)
- [Arquitetura](#arquitetura)
- [Início rápido](#início-rápido)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Regras de negócio](#regras-de-negócio)
- [Documentação](#documentação)
- [Limitações conhecidas](#limitações-conhecidas)
- [Próximos passos](#próximos-passos)
- [Autores](#autores)

---

## Funcionalidades

| Papel | O que faz |
|---|---|
| **Aluno** | Consulta planos e modalidades, acompanha contratos e pagamentos, atualiza seus dados e sua senha |
| **Funcionário** (`FUNCIONARIO`) | Cadastra e atende alunos, cria e cancela contratos, registra pagamentos e consulta o catálogo |
| **Administrador** (`ADMIN`) | Tem as permissões do funcionário e ainda gerencia funcionários, modalidades e planos |

> [!WARNING]
> A contratação de planos pela área do aluno não funciona na versão atual da interface. Funcionários e administradores criam contratos normalmente. Veja [Limitações conhecidas](#limitações-conhecidas).

---

## Arquitetura

```mermaid
flowchart LR
    U[Navegador] -->|arquivos estáticos| F[Frontend<br>HTML, CSS e JS]
    U -->|"REST + JWT (porta 8080)"| A[API<br>Spring Boot]
    A -->|"JPA (porta 5432)"| B[(PostgreSQL)]
    M[Flyway] -->|migrações| B
```

| Camada | Tecnologias |
|---|---|
| Frontend | HTML5, CSS3 e JavaScript, sem framework e sem build |
| API | Java 21, Spring Boot 4.1.2, Spring Security, Spring Data JPA, MapStruct, Lombok |
| Autenticação | JWT stateless (JJWT) e senhas com BCrypt |
| Banco de dados | PostgreSQL 16 com migrações Flyway |
| Documentação da API | Swagger UI (springdoc-openapi) |
| Ferramentas | Maven Wrapper e Docker Compose para o banco |

---

## Início rápido

### Pré-requisitos

- Git
- JDK 21
- Docker com Docker Compose, ou um PostgreSQL local
- Python ou Node.js para servir o frontend (ou a extensão Live Server)

### 1. Clonar o repositório

```bash
git clone https://github.com/PedroAfonso10/Sistema_de_academia.git
cd Sistema_de_academia
```

### 2. Configurar o ambiente

Crie o arquivo `backend/academia/.env`:

```dotenv
POSTGRES_DB=academia
POSTGRES_USER=academia_user
POSTGRES_PASSWORD=troque_esta_senha

JWT_SECRET=troque_por_um_segredo_aleatorio_com_no_minimo_32_bytes
ADMIN_CPF=00000000000
ADMIN_EMAIL=admin@exemplo.com
ADMIN_SENHA=troque_esta_senha_admin
```

### 3. Subir o banco e a API

No Linux ou macOS:

```bash
cd backend/academia
docker compose up -d
set -a; source .env; set +a
sh ./mvnw spring-boot:run
```

> [!IMPORTANT]
> O Docker Compose lê o `.env` sozinho, mas o Spring Boot não. No Windows ou em uma IDE, siga as [instruções do backend](backend/academia/README.md#5-pré-requisitos-e-como-executar-localmente).

### 4. Servir o frontend

Em outro terminal, a partir da raiz do repositório:

```bash
cd frontend
python -m http.server 8000
```

Não abra os arquivos direto do disco (`file://`), pois a API bloqueia essa origem.

### 5. Acessar

| O quê | Endereço |
|---|---|
| Aplicação | http://localhost:8000/login.html |
| API | `http://localhost:8080` |
| Swagger UI | http://localhost:8080/swagger-ui.html |

Entre com o `ADMIN_EMAIL` (ou `ADMIN_CPF`) e a `ADMIN_SENHA` do `.env`. Depois cadastre, nesta ordem: modalidades, planos, alunos e contratos.

---

## Estrutura do repositório

```text
Sistema_de_academia/
├── backend/
│   └── academia/            # API REST (Spring Boot)
│       ├── src/main/java/       # Controllers, services, entidades, segurança
│       ├── src/main/resources/  # application.yaml e migrações Flyway
│       ├── docker-compose.yaml  # PostgreSQL 16
│       └── pom.xml
└── frontend/                # Interface web
    ├── login.html
    ├── aluno.html
    ├── funcionario.html
    ├── admin.html
    ├── css/style.css
    └── js/                  # Rotas, cliente HTTP e lógica de cada tela
```

---

## Regras de negócio

- CPF e e-mail são únicos entre alunos e funcionários.
- A exclusão de pessoas é lógica: quem é desativado deixa de acessar, mas continua registrado.
- Um plano precisa de ao menos uma modalidade ativa no momento da criação.
- Cada aluno pode ter um único contrato `ATIVO`.
- O contrato guarda o valor mensal do plano no momento da assinatura.
- É permitido um pagamento por contrato em cada mês-calendário.

| Forma de pagamento | Ajuste sobre o valor mensal |
|---|---|
| `PIX` | 5% de desconto |
| `CARTAO` | 2,5% de acréscimo |
| `BOLETO` e `DINHEIRO` | Sem ajuste |

---

## Documentação

| Documento | Conteúdo |
|---|---|
| [README do backend](backend/academia/README.md) | Arquitetura, modelo de dados, matriz de permissões, erros, variáveis de ambiente e testes |
| [README do frontend](frontend/README.md) | Telas, integração com a API, padrões de código e solução de problemas |
| [Swagger UI](http://localhost:8080/swagger-ui.html) | Rotas e formatos de requisição e resposta (com a API rodando) |

---

## Limitações conhecidas

**Interface**

- Na área do aluno, contratar um plano falha, e alguns dados de contratos e pagamentos não aparecem corretamente.
- Não há tela de autocadastro, embora a API ofereça essa rota.

**Sistema**

- Não há gateway de pagamento: o pagamento é apenas registrado.
- Um aluno pode registrar, pela API, o pagamento do próprio contrato sem confirmação da equipe.
- Não há recuperação de senha, renovação ou revogação de tokens.
- As listagens não têm paginação.
- Há somente um teste automatizado, de inicialização da aplicação, e nenhum pipeline de CI.
- A configuração atual é voltada ao desenvolvimento, com SQL e logs de segurança detalhados.

A lista completa está nos READMEs do [backend](backend/academia/README.md#6-limitações-conhecidas-e-escopo-atual) e do [frontend](frontend/README.md#limitações-conhecidas).

---

## Próximos passos

1. Alinhar a área do aluno aos contratos da API.
2. Criar testes de regras de negócio, segurança e integração.
3. Restringir ou confirmar pagamentos registrados por alunos.
4. Padronizar as respostas de erro, incluindo as falhas de validação.
5. Adicionar `Dockerfile`, pipeline de CI e perfis de desenvolvimento e produção.

---

## Autores

- **[Pedro Afonso](https://github.com/PedroAfonso10)**
- **Wagner Batista**
- **Iarley Daniel**

<div align="center">

[⬆ Voltar ao topo](#sistema-de-academia)

</div>
