<div align="center">

# Sistema de Academia — Frontend

**Interface web para login e painéis de aluno, funcionário e administrador,<br>integrada à API REST do sistema.**

<p>
  <img alt="HTML5" src="https://img.shields.io/badge/HTML5-E34F26?logo=html5&style=for-the-badge&logoColor=white">
  <img alt="CSS3" src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-puro-F7DF1E?logo=javascript&style=for-the-badge&logoColor=black">
  <img alt="JWT" src="https://img.shields.io/badge/Auth-JWT-000000?logo=jsonwebtokens&style=for-the-badge&logoColor=white">
</p>

[Como executar](#como-executar) •
[Telas](#telas-e-funcionalidades) •
[Integração com a API](#integração-com-a-api) •
[Limitações](#limitações-conhecidas) •
[Backend](../backend/academia/README.md)

</div>

---

## Visão geral

O frontend é feito em HTML, CSS e JavaScript puro, sem framework, sem etapa de build e sem dependências para instalar. Cada página carrega scripts simples (sem módulos) e conversa com a API por `fetch`, enviando o token JWT no cabeçalho `Authorization`.

- **Três painéis:** aluno, funcionário e administrador, cada um protegido por papel.
- **Rotas centralizadas:** todos os endereços da API ficam em `js/routes.js`.
- **Cliente HTTP único:** sessão, erros e avisos na tela ficam em `js/api.js`.
- **Tema claro e escuro:** segue a preferência do sistema operacional.

## Sumário

- [Como executar](#como-executar)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Autenticação e papéis](#autenticação-e-papéis)
- [Telas e funcionalidades](#telas-e-funcionalidades)
- [Integração com a API](#integração-com-a-api)
- [Padrões de interface e código](#padrões-de-interface-e-código)
- [Limitações conhecidas](#limitações-conhecidas)
- [Solução de problemas](#solução-de-problemas)

---

## Como executar

### Pré-requisitos

- A API rodando em `http://localhost:8080` (veja o [README do backend](../backend/academia/README.md#5-pré-requisitos-e-como-executar-localmente)).
- Um navegador atual.
- Um servidor de arquivos estáticos.

### Servir os arquivos

Escolha uma das opções, a partir da pasta `frontend`:

| Opção | Como iniciar | Endereço |
|---|---|---|
| Python | `python -m http.server 8000` | `http://localhost:8000/login.html` |
| Node.js | `npx serve -l 3000` | `http://localhost:3000/login.html` |
| VS Code | Extensão Live Server, em `login.html` | Porta `5500` |
| IntelliJ IDEA | Abrir `login.html` no navegador pela IDE | Porta `63342` |

> [!IMPORTANT]
> Não abra os arquivos direto do disco (`file://`). A API só aceita as origens configuradas no CORS, que por padrão são as portas acima em `localhost` (e `127.0.0.1` nas portas `3000`, `5500` e `8000`). Para usar outra origem, defina `CORS_ALLOWED_ORIGINS` no backend.

### Apontar para outra API

Altere a constante no início de `js/routes.js`:

```js
const API_BASE_URL = "http://localhost:8080";
```

### Primeiro acesso

1. Entre em `login.html` com o `ADMIN_EMAIL` (ou `ADMIN_CPF`) e a `ADMIN_SENHA` configurados no backend.
2. No painel do administrador, cadastre **modalidades** e depois **planos**.
3. Cadastre **funcionários** e **alunos**, informando a senha inicial de cada um.
4. Crie **contratos** e registre os **pagamentos**.

---

## Estrutura de pastas

```text
frontend/
├── index.html           # Ponto de entrada com redirecionamento por sessão
├── login.html           # Entrada e escolha de painel do administrador
├── autocadastro.html    # Cadastro público de novo aluno
├── aluno.html           # Área do aluno
├── funcionario.html     # Painel do funcionário
├── admin.html           # Painel do administrador
├── css/
│   └── style.css        # Estilos e variáveis de cor, compartilhados
└── js/
    ├── routes.js        # URL base, rotas da API, páginas por papel e formas de pagamento
    ├── api.js           # Sessão (JWT), apiFetch, tratamento de erros e avisos
    ├── ui.js            # Formatação, validações alinhadas aos DTOs, modais, abas e perfil
    ├── index.js         # Redirecionamento inicial conforme sessão
    ├── login.js         # Lógica do login
    ├── autocadastro.js  # Lógica do autocadastro de aluno
    ├── aluno.js         # Lógica da área do aluno
    ├── funcionario.js   # Lógica do painel do funcionário
    └── admin.js         # Lógica do painel do administrador
```

A ordem dos scripts em cada página importa: `routes.js`, depois `api.js`, depois `ui.js` (nas telas que usam helpers compartilhados de UI) e, por fim, o script da tela.

---

## Autenticação e papéis

O login aceita **e-mail ou CPF** e senha. O token recebido é salvo no `localStorage` (chave `token`), e o `id` e o `papel` são lidos do próprio token.

| Papel | Destino após o login | Páginas permitidas |
|---|---|---|
| `ALUNO` | `aluno.html` | Área do aluno |
| `FUNCIONARIO` | `funcionario.html` | Painel do funcionário |
| `ADMIN` | Escolha de painel | Painel do administrador e painel do funcionário |

- Sem sessão válida, a página redireciona para o login.
- Com um papel não permitido, redireciona para o painel do próprio papel.
- Token expirado ou resposta `401` em página protegida encerram a sessão.

> [!NOTE]
> A proteção no navegador serve apenas à navegação. Quem garante as permissões é a API.

---

## Telas e funcionalidades

### Entrada (`index.html`), Login (`login.html`) e Autocadastro (`autocadastro.html`)

- **`index.html`**: verifica se existe sessão válida no navegador e redireciona automaticamente para o painel correspondente (ou para `login.html` quando não há sessão ou o usuário é `ADMIN`).
- **`login.html`**: formulário de acesso por identificador (e-mail ou CPF) e senha, link para autocadastro e, para o `ADMIN`, escolha entre o painel administrativo e o de funcionário.
- **`autocadastro.html`**: formulário público de criação de conta para alunos (`POST /alunos/autocadastro`) com validação de CPF (11 dígitos), e-mail, data de nascimento no passado e senha de 6 a 72 caracteres.

### Painel do funcionário (`funcionario.html`)

| Aba | O que permite |
|---|---|
| Alunos | Listar, filtrar, cadastrar, editar, definir senha e desativar. Para `ADMIN`, também mostrar inativos e reativar |
| Contratos | Listar, criar, ver pagamentos e cancelar contratos ativos |
| Pagamentos | Listar, filtrar por número do contrato e registrar |
| Planos e modalidades | Somente consulta |
| Meus dados | Atualizar nome, e-mail e data de nascimento. Perfil e data de admissão são somente leitura |
| Senha | Alterar a própria senha |

### Painel do administrador (`admin.html`)

| Aba | O que permite |
|---|---|
| Funcionários | Listar (com opção de incluir inativos), cadastrar com perfil, editar, redefinir senha, desativar e reativar |
| Alunos | Listar (com opção de incluir inativos), cadastrar, editar, redefinir senha, desativar e reativar |
| Modalidades | Criar, editar, desativar e reativar |
| Planos | Criar e editar com seleção de modalidades, desativar e reativar |
| Contratos | Listar, criar e cancelar contratos ativos |
| Pagamentos | Listar e registrar |
| Meus dados | Atualizar nome, e-mail e data de nascimento. Perfil e data de admissão são somente leitura |
| Minha senha | Alterar a própria senha |

O administrador não consegue desativar o próprio cadastro pela tela.

### Área do aluno (`aluno.html`)

| Aba | O que permite |
|---|---|
| Meus contratos | Listar, ver detalhes, cancelar contratos ativos, consultar e registrar pagamentos em contratos ativos |
| Planos | Consultar planos ativos, ver modalidades incluídas e contratar |
| Modalidades | Consultar modalidades ativas |
| Meus dados | Atualizar nome, e-mail e data de nascimento (CPF e matrícula são exibidos como somente leitura) |
| Senha | Alterar a própria senha |

---

## Integração com a API

### Rotas utilizadas

| Recurso | Método e caminho | Usado por |
|---|---|---|
| Login | `POST /auth/login` | Login |
| Senha própria | `PUT /auth/senha` | Todos os painéis |
| Senha de outra pessoa | `PUT /auth/contas/{pessoaId}` | Funcionário, Admin |
| Autocadastro de aluno | `POST /alunos/autocadastro` | Autocadastro (público) |
| Alunos | `GET /alunos`, `POST /alunos/cadastros` | Funcionário, Admin |
| Alunos inativos incluídos | `GET /alunos/todos` | Admin |
| Um aluno | `GET` e `PUT /alunos/{id}` | Aluno, Funcionário, Admin |
| Situação do aluno | `PATCH /alunos/{id}/desativar` e `/reativar` | Funcionário (desativa pela tela), Admin |
| Funcionários | `GET /funcionarios`, `/funcionarios/todos`, `POST /funcionarios/cadastros` | Admin |
| Um funcionário | `GET` e `PUT /funcionarios/{id}` | Funcionário (próprio), Admin |
| Situação do funcionário | `PATCH /funcionarios/{id}/desativar` e `/reativar` | Admin |
| Modalidades e planos | `GET /v1/modalidades`, `GET /v1/planos`, `GET /v1/planos/{id}` | Todos os painéis |
| Gestão do catálogo | `POST` em `/v1/modalidades` e `/v1/planos`; `PATCH` em `/{id}`, `/{id}/ativar` e `/{id}/desativar` | Admin |
| Contratos | `GET` e `POST /v1/contratos`, `GET /v1/contratos/{id}`, `PATCH /v1/contratos/{id}/cancelar` | Todos os painéis |
| Pagamentos | `GET` e `POST /v1/pagamentos` | Todos os painéis |
| Pagamentos de um contrato | `GET /v1/pagamentos/contrato/{contratoId}` | Aluno, Funcionário, Admin |

### Corpos enviados pela interface

| Operação | Campos |
|---|---|
| Autocadastro de aluno | `nome`, `cpf`, `email`, `dataNascimento`, `senha` |
| Cadastrar aluno | `nome`, `cpf`, `email`, `dataNascimento` |
| Definir senha | `senha` |
| Cadastrar funcionário | `nome`, `cpf`, `email`, `dataNascimento`, `perfil`, `senha` |
| Editar aluno ou funcionário | `nome`, `email`, `dataNascimento` |
| Modalidade | `nome`, `descricao` |
| Plano | `nome`, `valorMensal`, `duracaoMeses`, `modalidadeIds` |
| Contrato | `alunoId`, `planoId`, `tipoInicioContrato` (`IMEDIATO`) |
| Pagamento | `contratoId`, `formaPagamento` (`PIX`, `CARTAO`, `BOLETO`, `DINHEIRO`) |
| Alterar senha própria | `senhaAtual`, `novaSenha` |

O cadastro de aluno pela equipe acontece em **duas etapas**: primeiro `POST /alunos/cadastros` e depois `PUT /auth/contas/{id}` com a senha. Se a segunda falhar, o aluno continua cadastrado e a senha pode ser definida pelo botão **Definir senha** (funcionário) ou **Conta de acesso** (administrador).

### Cliente HTTP

```js
const alunos = await apiFetch(ROUTES.alunos.listar);

await apiFetch(ROUTES.pagamentos.base, {
    method: "POST",
    body: { contratoId: 1, formaPagamento: "PIX" },
});
```

| Opção | Padrão | Efeito |
|---|---|---|
| `method` | `"GET"` | Método HTTP |
| `body` | — | Objeto enviado como JSON |
| `auth` | `true` | Envia o token. Use `false` em rotas públicas |
| `alvoErro` | — | Elemento onde o erro aparece. Sem ele, vira um aviso flutuante |
| `silencioso` | `false` | Não exibe o erro, apenas lança `ApiError` |

A função devolve o JSON da resposta, ou `null` quando não há conteúdo. A mensagem de erro vem do campo enviado pela API (`message` ou `mensagem`). Sem ele, usa um texto padrão conforme o status.

---

## Padrões de interface e código

- **Vocabulário do domínio:** use sempre "funcionário" (`FUNCIONARIO`).
- **Estilo visual:** reaproveite as classes de `style.css` (`card`, `btn`, `campo`, `badge`, `modal`, `abas`) e as variáveis de cor em `:root`.
- **Fonte:** Archivo, carregada do Google Fonts, com alternativas do sistema.
- **Segurança na tela:** passe todo texto vindo da API por `esc()` antes de usar em `innerHTML`.
- **Contrato com a API:** use os nomes de campo dos DTOs do backend.
- **Rotas novas:** declare em `routes.js`, sem escrever URLs nos scripts das telas.
- **Senhas:** nos painéis de funcionário e administrador, têm de 6 a 72 caracteres e são enviadas como digitadas.

---

## Limitações conhecidas

- O funcionário não vê alunos inativos, porque a API restringe essa listagem ao administrador.
- Não há opção para iniciar o contrato no próximo mês (`PROXIMO_MES`): a interface envia `IMEDIATO`.
- A situação "REGISTRADO" dos pagamentos é um texto fixo da interface.
- As listas não têm paginação.
- Não há testes automatizados no frontend.
- O token fica no `localStorage`, acessível a qualquer script da página.

---

## Solução de problemas

| Sintoma | O que verificar |
|---|---|
| "Não foi possível conectar ao servidor" | A API está no ar? `API_BASE_URL` está correta? A origem do frontend está liberada no CORS? |
| Volta para o login sozinho | O token expira em 60 minutos. Entre novamente |
| "Você não tem permissão para esta ação" | O papel do usuário não permite a operação |
| Aluno não consegue entrar | Confirme que ele está ativo e que a senha foi definida |
| Não é possível criar um plano | Cadastre antes ao menos uma modalidade ativa |

<div align="center">

[⬆ Voltar ao topo](#sistema-de-academia--frontend)

</div>
