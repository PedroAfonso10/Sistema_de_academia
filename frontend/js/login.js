(function () {
    const form = document.getElementById("form-login");
    const erro = document.getElementById("erro");
    const btn = document.getElementById("btn-entrar");
    const escolhaAdmin = document.getElementById("escolha-admin");
    const btnSair = document.getElementById("btn-sair");

    function mostrarEscolhaAdmin() {
        form.hidden = true;
        escolhaAdmin.hidden = false;
    }

    /* ALUNO -> aluno.html | FUNCIONARIO -> funcionario.html | ADMIN -> escolha (admin.html ou funcionario.html) */
    function redirecionar(sessao) {
        if (sessao.papel === "ADMIN") {
            mostrarEscolhaAdmin();
            return;
        }
        const destino = PAGINAS_POR_PAPEL[sessao.papel];
        if (destino) {
            window.location.href = destino;
        } else {
            clearToken();
            showError("Perfil de acesso não reconhecido.", erro);
        }
    }

    // Já logado? Segue direto para o painel.
    const sessaoAtual = getSessao();
    if (sessaoAtual) redirecionar(sessaoAtual);

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearError(erro);

        const identificador = form.identificador.value.trim();
        const senha = form.senha.value;

        if (!identificador || !senha) {
            showError("Informe o identificador e a senha.", erro);
            return;
        }

        btn.disabled = true;
        btn.textContent = "Entrando…";

        try {
            const dados = await apiFetch(ROUTES.auth.login, {
                method: "POST",
                body: { identificador, senha },
                auth: false,
                alvoErro: erro,
            });

            if (!dados || !dados.token) {
                showError("Resposta inesperada do servidor: token ausente.", erro);
                return;
            }

            setToken(dados.token);
            const sessao = getSessao();
            if (!sessao) {
                clearToken();
                showError("Token inválido recebido do servidor.", erro);
                return;
            }
            redirecionar(sessao);
        } catch {
            // erro já exibido por apiFetch no elemento #erro
        } finally {
            btn.disabled = false;
            btn.textContent = "Entrar";
        }
    });

    btnSair.addEventListener("click", () => {
        clearToken();
        escolhaAdmin.hidden = true;
        form.hidden = false;
        form.reset();
        form.identificador.focus();
    });
})();
