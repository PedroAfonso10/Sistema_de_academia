(function () {
    const sessaoAtual = getSessao();
    if (sessaoAtual) {
        if (sessaoAtual.papel === "ADMIN") {
            window.location.replace("login.html");
            return;
        }
        const destino = PAGINAS_POR_PAPEL[sessaoAtual.papel];
        if (destino) {
            window.location.replace(destino);
            return;
        }
        clearToken();
    }

    const form = $("form-autocadastro");
    const erro = $("erro");
    const sucesso = $("sucesso");
    const btn = $("btn-cadastrar");

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearError(erro);
        clearError(sucesso);

        const dados = {
            nome: form.nome.value.trim(),
            cpf: limparCpf(form.cpf.value),
            email: form.email.value.trim(),
            dataNascimento: form.dataNascimento.value,
            senha: form.senha.value,
        };
        const falha = validarDadosCadastroPessoa(dados, {
            exigirSenha: true,
            confirmarSenha: form.confirmarSenha.value,
        });
        if (falha) {
            showError(falha, erro);
            return;
        }

        btn.disabled = true;
        btn.textContent = "Cadastrando…";

        let cadastrado = false;
        try {
            await apiFetch(ROUTES.alunos.autocadastro, {
                method: "POST",
                body: dados,
                auth: false,
                alvoErro: erro,
            });
            cadastrado = true;
            form.reset();
            showSuccess("Cadastro realizado com sucesso! Redirecionando para o login…", sucesso);
            showToast("Cadastro realizado com sucesso!", "ok");
            setTimeout(() => {
                window.location.href = "login.html";
            }, 1500);
        } catch {
            // erro já exibido por apiFetch no elemento #erro
        } finally {
            if (!cadastrado) {
                btn.disabled = false;
                btn.textContent = "Criar conta";
            }
        }
    });
})();
