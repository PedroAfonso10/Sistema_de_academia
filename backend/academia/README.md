<div align="center">

#  Sistema de Academia — Backend

**API REST para gestão de alunos, planos, contratos e mensalidades,<br>com autenticação stateless via JWT e controle de acesso por papéis.**

<p>
  <img alt="Java 21" src="https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&style=for-the-badge&logoColor=white">
  <img alt="Spring Boot 4.1.2" src="https://img.shields.io/badge/Spring%20Boot-4.1.2-6DB33F?logo=springboot&style=for-the-badge&logoColor=white">
  <img alt="Spring Security" src="https://img.shields.io/badge/Spring%20Security-RBAC-6DB33F?logo=springsecurity&style=for-the-badge&logoColor=white">
  <img alt="JWT" src="https://img.shields.io/badge/JWT-jjwt%200.12.6-000000?logo=jsonwebtokens&style=for-the-badge&logoColor=white">
  <img alt="PostgreSQL 16" src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&style=for-the-badge&logoColor=white">
  <img alt="Maven" src="https://img.shields.io/badge/Maven-3.10.1-C71A36?logo=apachemaven&style=for-the-badge&logoColor=white">
</p>

[Início rápido](#5-pré-requisitos-e-como-executar-localmente) •
[Swagger UI](http://localhost:8080/swagger-ui.html) •
[Segurança](#3-segurança-e-controle-de-acesso-rbac) •
[Arquitetura](#2-arquitetura-e-tecnologias) •
[Roadmap](#7-roadmap--melhorias-futuras)

</div>

---

## Visão geral

Este documento descreve o backend do sistema, que cobre o ciclo principal de uma academia: o administrador monta o catálogo, o aluno é cadastrado, assina um plano e tem suas mensalidades registradas. Trata-se de um projeto acadêmico.

```mermaid
flowchart LR
    A[Modalidades] --> B[Planos]
    B --> D[Contrato]
    C[Aluno] --> D
    D --> E[Mensalidades]
```

### Destaques

| | |
|---|---|
| 🔐 **Segurança** | JWT stateless, senhas com BCrypt e três papéis (`ALUNO`, `FUNCIONARIO`, `ADMIN`) |
| 🧩 **Padrões de projeto** | *Factory Method* no início do contrato e *Strategy* no cálculo do pagamento |
| 🗄️ **Banco versionado** | PostgreSQL com migrações Flyway e validação do esquema pelo Hibernate |
| 🧱 **Arquitetura em camadas** | Controllers, services, repositories, DTOs e mapeamento com MapStruct |

## Sumário

1. [Objetivos do sistema](#1-objetivos-do-sistema)
2. [Arquitetura e tecnologias](#2-arquitetura-e-tecnologias)
3. [Segurança e controle de acesso](#3-segurança-e-controle-de-acesso-rbac)
4. [Documentação da API](#4-documentação-da-api)
5. [Como executar localmente](#5-pré-requisitos-e-como-executar-localmente)
6. [Limitações conhecidas](#6-limitações-conhecidas-e-escopo-atual)
7. [Roadmap](#7-roadmap--melhorias-futuras)
8. [Autores](#8-autores)

---

## 1. Objetivos do sistema

| Necessidade | Como a API resolve |
|---|---|
| Gestão de alunos | Autocadastro público ou cadastro pela equipe, matrícula gerada automaticamente, atualização, desativação lógica e reativação |
| Gestão de funcionários | Cadastro com perfil `FUNCIONARIO` ou `ADMIN`, filtro por perfil, desativação e reativação |
| Catálogo | Modalidades e planos (valor mensal, duração em meses e modalidades incluídas), com ativação e desativação |
| Contratos | Assinatura com início imediato ou no próximo mês, cancelamento e encerramento de contratos vencidos |
| Mensalidades | Registro de pagamento por PIX, cartão, boleto ou dinheiro, com cálculo do valor final |
| Controle de acesso | Login por e-mail ou CPF, token JWT e permissões por papel |

### Regras de negócio principais

**Pessoas**
- CPF e e-mail são únicos entre alunos e funcionários. O CPF deve ter 11 dígitos e não pode ser alterado pela atualização.
- A matrícula do aluno é formada pelo ano atual seguido de um sequencial de 5 dígitos (ex.: `202600001`).
- Pessoas inativas não autenticam, inclusive se ainda tiverem um token válido.

**Modalidades e planos**
- Os nomes de modalidades e de planos não podem se repetir (comparação sem diferenciar maiúsculas e minúsculas).
- Um plano precisa de ao menos uma modalidade, e só é possível vincular modalidades ativas.
- Modalidades e planos desativados não podem ser atualizados.
- Um plano com contratos ativos não pode ser desativado.

**Contratos**
- O aluno e o plano precisam estar ativos, e o aluno não pode ter outro contrato `ATIVO`.
- `IMEDIATO` (padrão) começa na data da assinatura. `PROXIMO_MES` começa no dia 1º do mês seguinte.
- A data final é a data de início somada à duração do plano. O valor mensal fica registrado no contrato no momento da assinatura.
- Estados: `ATIVO`, `CANCELADO` e `ENCERRADO`. Só contratos ativos podem ser cancelados.

```mermaid
stateDiagram-v2
    [*] --> ATIVO: assinatura
    ATIVO --> CANCELADO: cancelamento
    ATIVO --> ENCERRADO: vigência vencida
    CANCELADO --> [*]
    ENCERRADO --> [*]
```

**Pagamentos**
- Exigem contrato ativo e não vencido.
- É permitido um pagamento por contrato em cada mês-calendário, sempre com a data atual.

| Forma de pagamento | Ajuste sobre o valor mensal |
|---|---|
| `PIX` | 5% de desconto |
| `CARTAO` | 2,5% de acréscimo |
| `BOLETO` | Sem ajuste |
| `DINHEIRO` | Sem ajuste |

---

## 2. Arquitetura e tecnologias

### Stack

| Tecnologia | Versão | Uso |
|---|---|---|
| Java | 21 | Linguagem |
| Spring Boot (parent) | 4.1.2 | Base da aplicação |
| Spring Web MVC | Gerenciada pelo Spring Boot | API REST |
| Spring Data JPA / Hibernate | Gerenciada pelo Spring Boot | Persistência |
| Spring Security | Gerenciada pelo Spring Boot | Autenticação e autorização |
| springdoc-openapi (Swagger UI) | 3.1.1 | Documentação interativa da API |
| Spring Validation | Gerenciada pelo Spring Boot | Validação dos DTOs |
| Flyway + `flyway-database-postgresql` | Gerenciada pelo Spring Boot | Migrações do banco (`V1` a `V9`) |
| Driver PostgreSQL | Gerenciada pelo Spring Boot | Conexão com o banco |
| PostgreSQL (imagem Docker) | 16 | Banco de dados |
| JJWT (`api`, `impl`, `jackson`) | 0.12.6 | Geração e validação de JWT |
| MapStruct | 1.6.3 | Mapeamento entre entidades e DTOs |
| Lombok | Gerenciada pelo Spring Boot | Redução de código repetitivo |
| `lombok-mapstruct-binding` | 0.2.0 | Integração entre os processadores de anotação |
| Maven (via Wrapper 3.3.4) | 3.10.1 | Build |

### Estrutura do backend (`backend/academia`)

```text
.
├── .mvn/wrapper/              # Configuração do Maven Wrapper
├── src/
│   ├── main/
│   │   ├── java/              # Código-fonte da API
│   │   └── resources/         # application.yaml e migrações Flyway
│   └── test/java/             # Testes
├── docker-compose.yaml        # PostgreSQL 16
├── mvnw / mvnw.cmd            # Scripts do Maven Wrapper
└── pom.xml                    # Dependências e build
```

### Organização de pacotes (`com.example.academia`)

| Pacote | Responsabilidade |
|---|---|
| `controller` | Rotas HTTP, validação de entrada e códigos de resposta |
| `service` | Regras de negócio, transações e checagem de propriedade dos recursos |
| `repository` | Interfaces Spring Data JPA |
| `model.entity` / `model.enums` | Entidades e enumerações do domínio |
| `dto.request` / `dto.response` | Contratos de entrada e saída da API |
| `mapper` | Conversores MapStruct |
| `security` | Filtro e serviço JWT, `UserDetails` e respostas 401/403 |
| `config` | Segurança e CORS, relógio e criação do administrador inicial |
| `validator` | Validações reutilizáveis de pessoa e pagamento |
| `exception` | Exceções de domínio |
| `handler` | Tratamento global de exceções (`@RestControllerAdvice`) |
| `pattern.factory` | **Factory Method** para a data de início do contrato |
| `pattern.strategy` | **Strategy** para o cálculo do valor por forma de pagamento |

### Modelo de dados

```mermaid
erDiagram
    PESSOA ||--o| ALUNO : "é um"
    PESSOA ||--o| FUNCIONARIO : "é um"
    PESSOA ||--o| CONTA_ACESSO : "possui"
    ALUNO ||--o{ CONTRATO : "assina"
    PLANO ||--o{ CONTRATO : "origina"
    CONTRATO ||--o{ PAGAMENTO : "recebe"
    PLANO ||--o{ PLANO_MODALIDADE : "inclui"
    MODALIDADE ||--o{ PLANO_MODALIDADE : "compõe"
```

`Aluno` e `Funcionario` herdam de `Pessoa` com a estratégia JPA `JOINED`. O Hibernate está configurado com `ddl-auto: validate`, portanto o esquema é criado apenas pelo Flyway.

---

## 3. Segurança e controle de acesso (RBAC)

### Fluxo de autenticação

```mermaid
sequenceDiagram
    participant C as Cliente
    participant A as API
    participant B as Banco
    C->>A: POST /auth/login (identificador, senha)
    A->>B: Busca pessoa e conta de acesso
    A->>A: Compara a senha com o hash BCrypt
    A-->>C: 200 com o token JWT
    C->>A: Requisição com Authorization: Bearer token
    A->>A: Valida assinatura e expiração
    A->>B: Recarrega a pessoa pelo id
    A-->>C: Resposta conforme o papel atual
```

- **Stateless:** sem sessão no servidor e sem cookies. A proteção CSRF está desabilitada.
- **Identificador:** se contiver `@`, é tratado como e-mail. Caso contrário, como CPF.
- **Token:** assinado com HMAC a partir de `JWT_SECRET`, com `sub` (id da pessoa), claim `papel` e validade de 60 minutos.
- **Estado atualizado:** a cada requisição, o papel e o status ativo são lidos do banco.
- **Senhas:** armazenadas com BCrypt. Senhas definidas pela API têm de 6 a 72 caracteres.
- **Duas camadas:** regras por rota no `SecurityConfig` e, nos services, `@PreAuthorize` e checagens de propriedade.

### Matriz de permissões

O papel `ADMIN` herda todas as permissões de `FUNCIONARIO`. "Próprio" significa restrito aos dados de quem está autenticado.

| Operação | Público | Aluno | Funcionário | Admin |
|---|:---:|:---:|:---:|:---:|
| Login e autocadastro de aluno | ✅ | ✅ | ✅ | ✅ |
| Consultar planos e modalidades | ✅ | ✅ | ✅ | ✅ |
| Criar, alterar, ativar e desativar planos e modalidades | ❌ | ❌ | ❌ | ✅ |
| Alterar a própria senha | ❌ | ✅ | ✅ | ✅ |
| Consultar e atualizar aluno | ❌ | Próprio | ✅ | ✅ |
| Cadastrar, listar ativos, desativar e reativar alunos | ❌ | ❌ | ✅ | ✅ |
| Listar todos os alunos, incluindo inativos | ❌ | ❌ | ❌ | ✅ |
| Criar ou redefinir a senha de um aluno | ❌ | ❌ | ✅ | ✅ |
| Criar ou redefinir a senha de funcionário ou admin | ❌ | ❌ | ❌ | ✅ |
| Consultar e atualizar funcionário | ❌ | ❌ | Próprio | ✅ |
| Cadastrar, listar, desativar e reativar funcionários | ❌ | ❌ | ❌ | ✅ |
| Assinar, listar, consultar e cancelar contratos | ❌ | Próprios | ✅ | ✅ |
| Registrar e consultar pagamentos | ❌ | Próprios | ✅ | ✅ |

### CORS

As origens permitidas vêm de `CORS_ALLOWED_ORIGINS`. O padrão inclui `localhost` e `127.0.0.1` nas portas `3000`, `5500` e `8000`. Métodos aceitos: `GET`, `POST`, `PUT`, `PATCH`, `DELETE` e `OPTIONS`. Cabeçalhos aceitos: `Authorization`, `Content-Type` e `Accept`.

---

## 4. Documentação da API

A referência interativa das rotas, com os formatos de requisição e resposta, está no Swagger UI:

### 📘 [Abrir o Swagger UI](http://localhost:8080/swagger-ui.html)

O link funciona com a aplicação rodando localmente. Se `SERVER_PORT` for alterada, ajuste a porta no endereço.

Para testar rotas protegidas:

1. Execute o login com e-mail ou CPF e senha.
2. Copie o token retornado.
3. Clique em **Authorize** e cole o token.

### Respostas de erro

| Status | Situação |
|---|---|
| 400 | Falha de validação dos DTOs ou dados inválidos (ex.: senha atual incorreta) |
| 401 | Credenciais inválidas, token ausente, inválido ou expirado |
| 403 | Papel sem permissão ou acesso a dados de outra pessoa |
| 404 | Recurso não encontrado |
| 409 | CPF ou e-mail já cadastrado |
| 422 | Regra de negócio violada |

Exceções de domínio retornam:

```json
{
  "message": "Aluno já possui um contrato ativo"
}
```

Erros gerados pelo filtro de segurança retornam:

```json
{
  "status": 401,
  "erro": "Não autenticado",
  "mensagem": "Autenticação necessária ou token inválido.",
  "timestamp": "2026-12-04T10:00:00"
}
```

Falhas de validação (`@Valid`) não têm tratamento próprio e usam a resposta padrão do Spring.

---

## 5. Pré-requisitos e como executar localmente

### Pré-requisitos

- JDK 21
- Git
- Docker com Docker Compose, ou um PostgreSQL local (a imagem usada é a `postgres:16`)
- Acesso à internet no primeiro build, para o Maven Wrapper baixar o Maven e as dependências

### 1. Clonar o repositório

```bash
git clone https://github.com/PedroAfonso10/Sistema_de_academia.git
cd Sistema_de_academia/backend/academia
```

### 2. Configurar as variáveis de ambiente

Crie um arquivo `.env` em `backend/academia` (já ignorado pelo Git):

```dotenv
POSTGRES_DB=academia
POSTGRES_USER=academia_user
POSTGRES_PASSWORD=troque_esta_senha

JWT_SECRET=troque_por_um_segredo_aleatorio_com_no_minimo_32_bytes
ADMIN_CPF=00000000000
ADMIN_EMAIL=admin@exemplo.com
ADMIN_SENHA=troque_esta_senha_admin
```

| Variável | Obrigatória | Descrição |
|---|:---:|---|
| `POSTGRES_DB` | Para o Docker Compose | Nome do banco. Use `academia`, que é o nome fixado na URL de conexão |
| `POSTGRES_USER` | Sim | Usuário do banco |
| `POSTGRES_PASSWORD` | Sim | Senha do banco |
| `JWT_SECRET` | Sim | Chave de assinatura, com no mínimo 32 bytes |
| `ADMIN_CPF` | Sim | CPF do administrador inicial: exatamente 11 dígitos, sem pontuação |
| `ADMIN_EMAIL` | Sim | E-mail do administrador inicial |
| `ADMIN_SENHA` | Sim | Senha do administrador inicial |
| `SERVER_PORT` | Não | Porta da API (padrão `8080`) |
| `CORS_ALLOWED_ORIGINS` | Não | Origens autorizadas a consumir a API (CORS), separadas por vírgula |

> [!IMPORTANT]
> O Docker Compose lê o `.env` automaticamente, mas **o Spring Boot não**. As variáveis precisam estar no ambiente do processo da aplicação.

A configuração fica em `src/main/resources/application.yaml` (o projeto não usa `application.properties`). A conexão aponta para `jdbc:postgresql://localhost:5432/academia`. Para outro endereço, defina `SPRING_DATASOURCE_URL`.

### 3. Subir o banco

```bash
docker compose up -d
```

Sem Docker, crie no PostgreSQL local um banco chamado `academia` e um usuário com permissão para criar tabelas nele.

### 4. Rodar a aplicação

**Linux ou macOS**

```bash
set -a; source .env; set +a
sh ./mvnw spring-boot:run
```

**Windows (PowerShell)**

```powershell
Get-Content .env | Where-Object { $_ -match '^\s*[^#].*=' } | ForEach-Object {
    $nome, $valor = $_ -split '=', 2
    Set-Item -Path "Env:$($nome.Trim())" -Value $valor.Trim()
}
.\mvnw.cmd spring-boot:run
```

**IDE (IntelliJ IDEA, por exemplo)**

1. Abra `backend/academia/pom.xml` como projeto Maven.
2. Selecione o JDK 21 e habilite o processamento de anotações.
3. Na configuração de execução de `AcademiaApplication`, informe as variáveis de ambiente.
4. Execute a classe.

Na inicialização, o Flyway aplica as migrações e a aplicação cria o administrador, caso ainda não exista uma pessoa com o `ADMIN_CPF`.

### 5. Testar o acesso

Abra o [Swagger UI](http://localhost:8080/swagger-ui.html) e faça login com o `ADMIN_EMAIL` e a `ADMIN_SENHA` configurados.

### Build e testes

Com o banco ativo e as variáveis carregadas:

```bash
sh ./mvnw test
sh ./mvnw clean package
java -jar target/academia-0.0.1-SNAPSHOT.jar
```

---

## 6. Limitações conhecidas e escopo atual

### Fora do escopo atual

- Não há gateway de pagamento: o registro é apenas lançado no banco.
- Não há refresh token, logout ou revogação de tokens. Trocar a senha não invalida tokens já emitidos.
- Não há recuperação de senha pelo próprio usuário, confirmação de e-mail nem limite de tentativas de login.
- Não há controle de inadimplência, cobrança recorrente, parcelas em atraso ou estorno.
- Não há controle de frequência, treinos, turmas ou agendamentos.
- As listagens não têm paginação.
- Não há `Dockerfile` da aplicação nem pipeline de CI.
- Há somente um teste (`contextLoads`), que depende do banco e das variáveis de ambiente. Não há testes de regras de negócio ou de segurança.

### Comportamentos que exigem atenção

> [!WARNING]
> Revise estes pontos antes de qualquer uso fora do ambiente de desenvolvimento.

- Um aluno pode registrar o pagamento do próprio contrato, sem confirmação da equipe ou de um provedor.
- Contratos `PROXIMO_MES` já nascem como `ATIVO` e aceitam pagamento antes do início da vigência.
- O encerramento de contratos vencidos ocorre apenas em operações sobre contratos. Não há tarefa agendada, e um contrato vencido ainda não processado pode impedir a desativação do plano.
- As fábricas de contrato usam a data do sistema diretamente, sem o `Clock` configurado.
- A matrícula usa a contagem de alunos mais um. Cadastros simultâneos podem colidir, e o sequencial não reinicia a cada ano.
- O CPF é validado apenas pelo formato, sem conferência dos dígitos verificadores.
- No cadastro, a checagem de e-mail duplicado ocorre antes da conversão para minúsculas. Um e-mail repetido com outra capitalização é barrado só pelo banco, sem a resposta 409.
- A mensagem de CPF ou e-mail duplicado sai com texto redundante (`Já existe um(a) CPF já cadastrado. com os dados informados.`).
- A unicidade dos nomes de planos e modalidades é garantida apenas pela aplicação.
- Desativar uma modalidade não altera os planos que já a incluem.
- Não há proteção contra a desativação do próprio administrador ou do último administrador.
- A configuração versionada mantém `show-sql: true` e log `TRACE` do Spring Security, adequados apenas ao desenvolvimento.

---

## 7. Roadmap / melhorias futuras

| Prioridade | Melhoria |
|---|---|
| Alta | Testes unitários dos services, factories e estratégias; testes de integração e de autorização com Testcontainers |
| Alta | Normalizar o e-mail antes da validação e corrigir a mensagem de duplicidade |
| Alta | Padronizar o formato de erros (ex.: `ProblemDetail`) e detalhar os campos inválidos |
| Alta | Restringir ou confirmar o registro de pagamentos feito por alunos |
| Média | Perfis `dev` e `prod`, reduzindo os logs fora do desenvolvimento |
| Média | `Dockerfile` da aplicação e serviço da API no Docker Compose |
| Média | Pipeline de CI com GitHub Actions |
| Média | Paginação, ordenação e filtros nas listagens |
| Média | Tarefa agendada para encerrar contratos e estado próprio para contratos agendados |
| Baixa | Refresh token, revogação, recuperação de senha e limite de tentativas |
| Baixa | Cache para o catálogo de planos e modalidades |
| Baixa | Integração com gateway de pagamento e controle de inadimplência |

---

## 8. Autores

Backend desenvolvido por:

- **[Pedro Afonso](https://github.com/PedroAfonso10)**
- **Wagner Batista**
- **Iarley Daniel**

<div align="center">

[⬆ Voltar ao topo](#visão-geral)

</div>